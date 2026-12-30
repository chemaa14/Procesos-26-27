//Usaremos scrypt, incluido en Node.js, con una sal aleatoria para que dos usuarios con la misma contraseña tengan hashes diferentes

import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

// Los parámetros quedan identificados en el formato almacenado.
const PREFIJO = "scrypt-v1";
const OPCIONES = {
  N: 131072,
  r: 8,
  p: 1,
  maxmem: 256 * 1024 * 1024
};

// Cada cálculo ocupa unos 128 MB: sin tope, una docena de accesos simultáneos
// agota la memoria de la instancia. Los demás esperan en una cola corta.
const MAXIMO_SIMULTANEOS = 2;
const MAXIMO_EN_ESPERA = 40;
let activos = 0;
const espera = [];

export class ErrorServidorOcupado extends Error {
  constructor() {
    super("El servidor está ocupado. Vuelve a intentarlo en unos segundos.");
    this.name = "ErrorServidorOcupado";
    this.codigo = "SERVIDOR_OCUPADO";
  }
}

async function calcularScrypt(password, sal) {
  if (activos >= MAXIMO_SIMULTANEOS) {
    if (espera.length >= MAXIMO_EN_ESPERA) throw new ErrorServidorOcupado();
    // Quien termina cede su plaza directamente al siguiente.
    await new Promise(resolve => espera.push(resolve));
  } else {
    activos += 1;
  }
  try {
    return await scryptAsync(password, sal, 64, OPCIONES);
  } finally {
    const siguiente = espera.shift();
    if (siguiente) siguiente();
    else activos -= 1;
  }
}

// Las primeras que prueba cualquier atacante. No sustituye a elegir una buena.
const COMUNES = new Set([
  "12345678", "123456789", "1234567890", "87654321", "987654321", "0987654321",
  "password", "password1", "password12", "password123", "passw0rd", "p@ssw0rd",
  "contraseña", "contrasena", "contraseña1", "contrasena1", "contraseña123", "contrasena123",
  "qwertyui", "qwertyuiop", "qwerty12", "qwerty123", "1q2w3e4r", "1qaz2wsx", "asdfghjk", "asdfghjkl",
  "abcd1234", "abc12345", "abcdefgh", "12341234", "11223344", "iloveyou", "tequiero", "teamo123",
  "admin123", "admin1234", "administrador", "bienvenido", "welcome1", "letmein1",
  "sunshine", "princess", "princesa", "football", "barcelona", "realmadrid", "superman", "estrella",
  "cinematch", "cinematch1", "cinematch123", "peliculas"
]);

export function esPasswordComun(password) {
  const normal = String(password).trim().toLowerCase();
  return COMUNES.has(normal) || /^(.)\1*$/u.test(normal);
}

function esPasswordValida(password) {
  return (
    typeof password === "string" &&
    [...password].length >= 8 &&
    [...password].length <= 128
  );
}

export async function generarHash(password) {
  if (!esPasswordValida(password)) {
    throw new Error("La contraseña debe tener entre 8 y 128 caracteres.");
  }

  const sal = randomBytes(16);
  const hash = await calcularScrypt(password, sal);

  return `${PREFIJO}$${sal.toString("hex")}$${hash.toString("hex")}`;
}

export async function verificarPassword(password, hashGuardado) {
  if (!esPasswordValida(password) || typeof hashGuardado !== "string") {
    return false;
  }

  const partes = hashGuardado.split("$");

  if (partes.length !== 3) {
    return false;
  }

  const [version, salHex, hashHex] = partes;

  if (
    version !== PREFIJO ||
    !/^[a-f0-9]{32}$/.test(salHex) ||
    !/^[a-f0-9]{128}$/.test(hashHex)
  ) {
    return false;
  }

  const hashCalculado = await calcularScrypt(password, Buffer.from(salHex, "hex"));

  return timingSafeEqual(
    hashCalculado,
    Buffer.from(hashHex, "hex")
  );
}