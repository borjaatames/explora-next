/**
 * Referencia corta de la campaña con la que llegó la visita, para añadirla
 * al mensaje de WhatsApp y saber de qué anuncio viene cada consulta.
 *
 * Sale de `utm_campaign` (lo ponemos nosotros en la URL final del anuncio);
 * si solo hay identificador de clic de Google (gclid, gbraid, wbraid), «ads».
 * No se guarda en el dispositivo: vive en memoria mientras dure la visita.
 */
const LONGITUD_MAXIMA = 24;

export function referenciaDesdeUrl(busqueda: string): string | null {
  const parametros = new URLSearchParams(busqueda);
  const campana = (parametros.get("utm_campaign") ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, LONGITUD_MAXIMA);
  if (campana) return campana;
  const esClicDeGoogle = ["gclid", "gbraid", "wbraid"].some((clave) => parametros.has(clave));
  return esClicDeGoogle ? "ads" : null;
}

/** La visita llegó desde un anuncio de Google (identificador de clic o etiquetas cpc). */
export function esLlegadaDeAnuncio(busqueda: string): boolean {
  const parametros = new URLSearchParams(busqueda);
  if (["gclid", "gbraid", "wbraid"].some((clave) => parametros.has(clave))) return true;
  return parametros.get("utm_source") === "google" && parametros.get("utm_medium") === "cpc";
}

type Llegada = { referencia: string | null; deAnuncio: boolean };

let llegada: Llegada | undefined;

/**
 * Datos de la primera página de la visita. La primera llamada la hace
 * MedicionReservas al cargar; después se conserva al navegar por la web.
 * Solo en cliente.
 */
export function llegadaDeLaVisita(): Llegada {
  if (!llegada) {
    const busqueda = window.location.search;
    llegada = { referencia: referenciaDesdeUrl(busqueda), deAnuncio: esLlegadaDeAnuncio(busqueda) };
  }
  return llegada;
}

const MARCA = "(Ref. ";

/** Añade la referencia al final del mensaje, una sola vez. */
export function mensajeConReferencia(mensaje: string, referencia: string | null): string {
  if (!referencia || mensaje.includes(MARCA)) return mensaje;
  return `${mensaje}\n${MARCA}${referencia})`;
}
