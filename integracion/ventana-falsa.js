// Historial mínimo de un navegador, para probar la navegación sin DOM.
export function crearVentana(href = "http://localhost/") {
  const entradas = [{ href, state: null }], oyentes = [];
  let indice = 0;
  const cambiar = destino => {
    const antes = entradas[indice].href;
    indice = destino;
    if (entradas[indice].href !== antes) for (const fn of oyentes) fn();
  };
  const resolver = url => new URL(url, entradas[indice].href).href;
  const ventana = {
    recargas: 0, entradas, scrollY: 0, scrollTo() {},
    location: { get href() { return entradas[indice].href; }, reload() { ventana.recargas++; } },
    history: {
      get state() { return entradas[indice].state; },
      pushState(state, _titulo, url) {
        entradas.splice(indice + 1, Infinity, { href: resolver(url), state });
        indice++;
      },
      replaceState(state, _titulo, url) { entradas[indice] = { href: resolver(url), state }; },
      back() { if (indice > 0) cambiar(indice - 1); }
    },
    addEventListener(tipo, fn) { if (tipo === "hashchange") oyentes.push(fn); },
    irAEnlace(url) {
      entradas.splice(indice + 1, Infinity, { href: resolver(url), state: null });
      cambiar(indice + 1);
    }
  };
  return ventana;
}
