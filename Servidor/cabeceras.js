// Cabeceras de seguridad comunes a todas las respuestas.
// La página solo usa recursos propios e imágenes de TMDB.
const POLITICA_CONTENIDO = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' https://image.tmdb.org https://www.themoviedb.org",
  "connect-src 'self'",
  "form-action 'self'",
  "base-uri 'none'",
  "frame-ancestors 'none'"
].join("; ");

export function aplicarCabecerasSeguridad(respuesta, segura) {
  respuesta.setHeader("Content-Security-Policy", POLITICA_CONTENIDO);
  respuesta.setHeader("X-Content-Type-Options", "nosniff");
  respuesta.setHeader("X-Frame-Options", "DENY");
  respuesta.setHeader("Referrer-Policy", "no-referrer");
  respuesta.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  respuesta.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  respuesta.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  if (segura) respuesta.setHeader("Strict-Transport-Security", "max-age=31536000");
}
