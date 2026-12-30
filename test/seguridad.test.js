// Regresiones de los ataques reproducidos en docs/sprint4/S4-02-seguridad.md.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { connect } from "node:net";

import { crearAplicacion } from "../Servidor/api.js";
import { ErrorLimite, LimitesMemoria, REGLAS, ipCliente } from "../Servidor/limites.js";
import { ErrorServidorOcupado, generarHash } from "../Servidor/passwords.js";

const PASSWORD = "Mi frase secreta para CineMatch";

async function conServidor(opciones, comprobar) {
  const { servidor, logica } = crearAplicacion({ registrarActividad: () => {}, ...opciones });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  const { port } = servidor.address();
  const pedir = (ruta, { metodo = "GET", cuerpo, cabeceras = {} } = {}) =>
    fetch(`http://127.0.0.1:${port}${ruta}`, {
      method: metodo,
      headers: { "X-CineMatch": "1", "Content-Type": "application/json", ...cabeceras },
      body: cuerpo && JSON.stringify(cuerpo)
    });
  try {
    await comprobar({ pedir, logica, port });
  } finally {
    servidor.closeAllConnections();
    await new Promise(resolve => servidor.close(resolve));
  }
}

const peticion = (reenviada, remota = "10.0.0.1") => ({
  headers: reenviada === undefined ? {} : { "x-forwarded-for": reenviada },
  socket: { remoteAddress: remota }
});

test("la fuerza bruta se frena aunque las peticiones lleguen a la vez", async () => {
  await conServidor({}, async ({ pedir, logica }) => {
    const ana = await logica.registrar({ nombre: "Ana", email: "ana@example.com", password: PASSWORD });
    await logica.confirmar(ana.id);
    const entrar = password => pedir("/api/login", { metodo: "POST", cuerpo: { email: "ana@example.com", password } });

    const { maximo } = REGLAS.loginCuentaIp;
    const estados = (await Promise.all(Array.from({ length: maximo + 5 }, (_, i) => entrar(`incorrecta-${i}`)))).map(r => r.status);
    assert.equal(estados.filter(e => e === 401).length, maximo);
    assert.equal(estados.filter(e => e === 429).length, 5);

    const frenada = await entrar(PASSWORD);
    assert.equal(frenada.status, 429);
    assert.ok(Number(frenada.headers.get("retry-after")) > 0);
    assert.equal((await frenada.json()).codigo, "DEMASIADAS_PETICIONES");
  });
});

test("un acceso correcto reinicia los intentos de la cuenta", async () => {
  await conServidor({}, async ({ pedir, logica }) => {
    const ana = await logica.registrar({ nombre: "Ana", email: "ana@example.com", password: PASSWORD });
    await logica.confirmar(ana.id);
    const entrar = async password => (await pedir("/api/login", { metodo: "POST", cuerpo: { email: "ana@example.com", password } })).status;
    // "corta" no llega a calcular el hash, pero también cuenta como intento.
    for (let vuelta = 0; vuelta < 2; vuelta += 1) {
      for (let i = 0; i < REGLAS.loginCuentaIp.maximo - 1; i += 1) assert.equal(await entrar("corta"), 401);
      assert.equal(await entrar(PASSWORD), 200);
    }
  });
});

test("los límites caducan y no mezclan reglas ni valores", async () => {
  let ahora = 0;
  const limites = new LimitesMemoria(() => ahora);
  const { maximo, ventanaMs } = REGLAS.recomendarUsuario;
  for (let i = 0; i < maximo; i += 1) await limites.exigir("recomendarUsuario", "ana");
  await assert.rejects(limites.exigir("recomendarUsuario", "ana"), ErrorLimite);
  await limites.exigir("recomendarUsuario", "luis");
  await limites.exigir("registroIp", "ana");
  ahora += ventanaMs;
  await limites.exigir("recomendarUsuario", "ana");
});

test("la IP no se puede falsificar con X-Forwarded-For", () => {
  assert.equal(ipCliente(peticion("1.1.1.1, 203.0.113.7"), true), "203.0.113.7");
  assert.equal(ipCliente(peticion("1.1.1.1"), false), "10.0.0.1");
  assert.equal(ipCliente(peticion(undefined, "::ffff:10.0.0.2"), true), "10.0.0.2");
  // Todas las direcciones de una misma red /64 comparten límite.
  assert.equal(ipCliente(peticion("2001:db8:0:1::1"), true), ipCliente(peticion("2001:db8::1:ffff:0:0:9"), true));
  assert.notEqual(ipCliente(peticion("2001:db8:0:1::1"), true), ipCliente(peticion("2001:db8:0:2::1"), true));
});

test("el cálculo de contraseñas tiene tope y se recupera después", async () => {
  const resultados = await Promise.allSettled(Array.from({ length: 43 }, () => generarHash(PASSWORD)));
  const rechazados = resultados.filter(r => r.status === "rejected");
  assert.equal(rechazados.length, 1);
  assert.ok(rechazados[0].reason instanceof ErrorServidorOcupado);
  assert.match(await generarHash(PASSWORD), /^scrypt-v1\$/);
});

test("todas las respuestas llevan cabeceras de seguridad y HSTS solo con HTTPS", async () => {
  for (const cookieSegura of [true, false]) {
    await conServidor({ cookieSegura }, async ({ pedir }) => {
      for (const ruta of ["/", "/api/health", "/api/perfil", "/no-existe"]) {
        const { headers } = await pedir(ruta);
        const politica = headers.get("content-security-policy");
        assert.match(politica, /default-src 'none'/);
        assert.match(politica, /frame-ancestors 'none'/);
        assert.doesNotMatch(politica, /unsafe/);
        assert.equal(headers.get("x-frame-options"), "DENY");
        assert.equal(headers.get("x-content-type-options"), "nosniff");
        assert.equal(headers.get("referrer-policy"), "no-referrer");
        assert.equal(headers.has("strict-transport-security"), cookieSegura);
      }
    });
  }
});

test("solicitar un correo tarda lo mismo exista o no la cuenta", async () => {
  const minimo = 300;
  const recuperaciones = { solicitar: async email => {
    if (email === "ana@example.com") await new Promise(resolve => setTimeout(resolve, 100));
  } };
  await conServidor({ recuperaciones, duracionMinimaCorreoMs: minimo }, async ({ pedir }) => {
    for (const email of ["ana@example.com", "nadie@example.com"]) {
      const inicio = performance.now();
      const r = await pedir("/api/password/solicitar", { metodo: "POST", cuerpo: { email } });
      assert.equal(r.status, 202);
      assert.ok(performance.now() - inicio >= minimo - 20);
    }
  });
});

test("una URL que empieza por // no provoca un error interno", async () => {
  await conServidor({}, async ({ port }) => {
    const linea = await new Promise((resolve, reject) => {
      let texto = "";
      const conexion = connect(port, "127.0.0.1", () =>
        conexion.write("GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n"));
      conexion.on("data", trozo => { texto += trozo; }).on("error", reject)
        .on("close", () => resolve(texto.split("\r\n")[0]));
    });
    assert.match(linea, / 404 /);
  });
});
