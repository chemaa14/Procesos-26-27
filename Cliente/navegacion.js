// Apartados con dirección propia. La dirección va tras «#», así que no llega al servidor.
export const SECCIONES = Object.freeze({
  buscar: "Buscar",
  "para-ti": "Para ti",
  listas: "Mis listas",
  plataformas: "Plataformas",
  cuenta: "Mi cuenta",
  admin: "Usuarios"
});
const PORTADA = Object.freeze({ seccion: "buscar" });

export function leerRuta(hash) {
  const [, seccion, id, sobra] = String(hash).split("/");
  if (!String(hash).startsWith("#/") || sobra !== undefined) return null;
  if (seccion === "pelicula") {
    return /^[1-9]\d{0,9}$/.test(id ?? "") ? { seccion, peliculaId: Number(id) } : null;
  }
  return id === undefined && Object.hasOwn(SECCIONES, seccion) ? { seccion } : null;
}

export const direccion = ({ seccion, peliculaId }) =>
  seccion === "pelicula" ? `#/pelicula/${peliculaId}` : `#/${seccion}`;

const iguales = (a, b) => a?.seccion === b?.seccion && a?.peliculaId === b?.peliculaId;

// alCambiar recibe la ruta nueva y la anterior, que es null al entrar en la cuenta.
export function crearNavegacion(ventana, { alCambiar }) {
  let usuario = null, actual = null;
  ventana.history.scrollRestoration = "manual";

  const hash = () => new URL(ventana.location.href).hash;

  function aplicar() {
    if (!usuario) return;
    let ruta = leerRuta(hash());
    // El servidor protege los datos; aquí solo se evita mostrar un apartado vacío.
    if (!ruta || (ruta.seccion === "admin" && usuario.rol !== "administrador")) {
      ruta = PORTADA;
      ventana.history.replaceState(null, "", direccion(ruta));
    }
    if (iguales(ruta, actual)) return;
    const anterior = actual;
    actual = ruta;
    alCambiar(ruta, anterior);
  }

  ventana.addEventListener("hashchange", () => {
    // Un enlace del correo abierto en esta misma pestaña se procesa al cargar la página.
    if (/^#(confirmar|recuperar)=/.test(hash())) ventana.location.reload();
    else aplicar();
  });

  function ir(ruta) {
    if (iguales(ruta, actual)) return;
    ventana.history.pushState({ interna: true }, "", direccion(ruta));
    aplicar();
  }

  return {
    ir,
    get ruta() { return actual; },
    // Una ficha abierta desde un enlace directo no tiene página anterior de CineMatch.
    volver() {
      if (ventana.history.state?.interna) ventana.history.back();
      else ir(PORTADA);
    },
    cambiarUsuario(nuevo) {
      if (nuevo?.id !== usuario?.id) actual = null;
      usuario = nuevo;
      aplicar();
    },
    // Al salir a propósito, la siguiente persona empieza por la portada.
    olvidar() {
      const { pathname, search } = new URL(ventana.location.href);
      ventana.history.replaceState(null, "", pathname + search);
    }
  };
}
