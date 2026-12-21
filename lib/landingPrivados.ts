import "server-only";
import {
  obtenerCiudadesConActividades,
  obtenerListaActividadesPorCiudad,
  type ActividadListItem,
} from "@/lib/actividades";

/**
 * Páginas de destino de Google Ads para los tours privados (solo ES y EN).
 * Cada página enseña TODOS los privados de Bókun publicados en la carpeta de
 * la ciudad (decisión de Borja, 21-12-2026), menos traslados y viajes de
 * varios días. Primero van los elegidos a mano en CONFIG y detrás el resto;
 * dentro de cada bloque, primero los de precio por grupo, luego los de más
 * opiniones de Tripadvisor del propio tour y por último los más baratos para 2
 * (así, entre dos tours iguales, sale antes el que tiene opiniones y mejor precio). Son `noindex`: existen para los anuncios y
 * no compiten con las páginas de privados de cada ciudad.
 */
export const IDIOMAS_LANDING = ["es", "en"] as const;
export type IdiomaLanding = (typeof IDIOMAS_LANDING)[number];

export type TipoSeccion = "ciudad" | "excursiones" | "isla";

type SeccionConfig = { tipo: TipoSeccion; ids: ReadonlyArray<number> };

/** Por debajo de esto no se publica la página en ese idioma. */
export const MIN_TOURS_LANDING = 3;

const CONFIG: Readonly<Record<string, ReadonlyArray<SeccionConfig>>> = {
  madrid: [
    { tipo: "ciudad", ids: [1037573, 827441, 863950, 857139, 884701, 1105243, 1066698] },
    {
      tipo: "excursiones",
      ids: [
        592598, 860686, 932533, 1176920, 592599, 1053243, 1263516, 932851,
        // Spanish Heritage Express Tours (contrato del 21-12-2026, 25 %)
        842082, 820795, 932310, 929044, 999561, 842083, 867420, 820794,
      ],
    },
  ],
  barcelona: [
    { tipo: "ciudad", ids: [1111975, 860154, 857523, 867340, 879770, 892578, 1064886, 1065162] },
    { tipo: "excursiones", ids: [674378, 869281, 905739, 1284764] },
  ],
  sevilla: [
    { tipo: "ciudad", ids: [793770, 793764, 603972, 638570, 793767, 810974, 896365, 1067013] },
    { tipo: "excursiones", ids: [860678, 793766, 878655, 1160070, 860683, 858871] },
  ],
  granada: [
    { tipo: "ciudad", ids: [793771, 884469, 793765, 793773, 860685, 933245, 1271488, 1131015] },
    { tipo: "excursiones", ids: [793772, 919053, 841521, 1269261] },
  ],
  malaga: [
    { tipo: "ciudad", ids: [853250, 936373, 1045111, 1053263] },
    { tipo: "excursiones", ids: [927267, 1024922, 1063256, 860693, 1175039, 857522, 860687, 1116475] },
  ],
  tenerife: [{ tipo: "isla", ids: [1174708, 1166612, 1075575, 1076595, 1076669] }],
  "gran-canaria": [{ tipo: "isla", ids: [1077434, 1136170, 1136411] }],
  lanzarote: [{ tipo: "isla", ids: [1083868, 1084359, 1082209, 1088153, 1083869] }],
  mallorca: [{ tipo: "isla", ids: [1065678, 1063362, 1060448, 1062820] }],
};

export type Opinion = {
  nota: number;
  total: number;
  /** «operador»: la nota es del proveedor en conjunto, no de este tour. */
  ambito: "tour" | "operador";
};

/**
 * Notas de Tripadvisor que da Bókun para cada producto (consultadas el
 * 20 dic 2026). Cuando el mismo número sale en todos los productos de un
 * proveedor, es la nota del proveedor y se dice así. Solo con 5 o más
 * opiniones. Hay que revisarlas cada mes.
 */
const OPINIONES: Readonly<Record<number, Opinion>> = {
  1037573: { nota: 5, total: 19, ambito: "tour" },
  842082: { nota: 5, total: 15, ambito: "tour" },
  842083: { nota: 5, total: 7, ambito: "tour" },
  827441: { nota: 5, total: 75, ambito: "tour" },
  857139: { nota: 5, total: 19, ambito: "tour" },
  860686: { nota: 5, total: 21, ambito: "tour" },
  884701: { nota: 5, total: 9, ambito: "tour" },
  1066698: { nota: 4.7, total: 382, ambito: "tour" },
  860154: { nota: 5, total: 17, ambito: "tour" },
  857523: { nota: 5, total: 64, ambito: "tour" },
  867340: { nota: 5, total: 6, ambito: "tour" },
  879770: { nota: 5, total: 9, ambito: "tour" },
  892578: { nota: 4.4, total: 8, ambito: "tour" },
  1065162: { nota: 4.6, total: 818, ambito: "tour" },
  674378: { nota: 4.9, total: 18294, ambito: "operador" },
  869281: { nota: 5, total: 5, ambito: "tour" },
  793770: { nota: 5, total: 189, ambito: "tour" },
  793764: { nota: 5, total: 22, ambito: "tour" },
  603972: { nota: 4.9, total: 537, ambito: "operador" },
  638570: { nota: 4.9, total: 537, ambito: "operador" },
  810974: { nota: 4.9, total: 537, ambito: "operador" },
  793767: { nota: 5, total: 18, ambito: "tour" },
  896365: { nota: 5, total: 6, ambito: "tour" },
  1067013: { nota: 4.7, total: 185, ambito: "tour" },
  860678: { nota: 5, total: 8, ambito: "tour" },
  793766: { nota: 5, total: 8, ambito: "tour" },
  878655: { nota: 5, total: 6, ambito: "tour" },
  858871: { nota: 4.9, total: 15, ambito: "tour" },
  793771: { nota: 5, total: 747, ambito: "tour" },
  793765: { nota: 4.9, total: 24, ambito: "tour" },
  793773: { nota: 5, total: 43, ambito: "tour" },
  793772: { nota: 4.8, total: 26, ambito: "tour" },
  853250: { nota: 5, total: 26, ambito: "tour" },
  936373: { nota: 4.7, total: 299, ambito: "tour" },
  927267: { nota: 5, total: 6, ambito: "tour" },
  860693: { nota: 5, total: 7, ambito: "tour" },
  857522: { nota: 4.7, total: 19, ambito: "tour" },
  860687: { nota: 5, total: 8, ambito: "tour" },
  1174708: { nota: 4.9, total: 51, ambito: "operador" },
  1166612: { nota: 4.9, total: 51, ambito: "operador" },
};

/** Productos con recogida en el alojamiento (o en el puerto) según Bókun. */
const CON_RECOGIDA: ReadonlySet<number> = new Set([
  592598, 592599, 674378, 793772, 841521, 857522, 857523, 858871, 860678, 860683, 860686, 860687, 860693,
  869281, 878655, 879770, 892578, 905739, 919053, 927267, 933245, 1024922, 1037573, 1045111, 1053243,
  1053263, 1060448, 1062820, 1063256, 1063362, 1065162, 1065678, 1066698, 1067013, 1075575, 1076595,
  1076669, 1077434, 1082209, 1083868, 1083869, 1084359, 1088153, 1111975, 1116475, 1136170, 1136411,
  1160070, 1166612, 1174708, 1175039, 1176920, 1263516, 1269261, 1284764,
  // Spanish Heritage Express Tours
  820794, 820795, 842082, 842083, 867420, 929044, 932310, 999561,
]);

export type TourLanding = {
  bokunId: number;
  titulo: string;
  url: string;
  imagen: string;
  imagenAlt: string;
  duracion: string;
  idiomas: string[];
  moneda: string;
  /** Total para 2 y para 4 personas, si el precio es por grupo. */
  totalDos: number | null;
  totalCuatro: number | null;
  /** Precio «desde» y si es por grupo, cuando no hay totales por tamaño. */
  precioDesde: number;
  precioPorGrupo: boolean;
  recogida: boolean;
  cancelacionGratuita: boolean;
  horasCancelacion: number | null;
  opinion: Opinion | null;
};

export type SeccionLanding = { tipo: TipoSeccion; tours: TourLanding[] };

export function esIdiomaLanding(idioma: string): idioma is IdiomaLanding {
  return (IDIOMAS_LANDING as readonly string[]).includes(idioma);
}

export function urlLandingPrivados(idioma: IdiomaLanding, ciudad: string): string {
  return idioma === "es" ? `/excursiones-privadas/${ciudad}` : `/en/private-tours/${ciudad}`;
}

const indices = new Map<IdiomaLanding, Map<number, ActividadListItem>>();

/** Fichas publicadas del idioma por id de Bókun (la ficha puede estar en otra ciudad). */
function indicePorBokun(idioma: IdiomaLanding): Map<number, ActividadListItem> {
  const guardado = indices.get(idioma);
  if (guardado) return guardado;
  const indice = new Map<number, ActividadListItem>();
  for (const ciudad of obtenerCiudadesConActividades(idioma)) {
    for (const a of obtenerListaActividadesPorCiudad(idioma, ciudad)) {
      if (a.proveedor === "bokun" && typeof a.bokunProductId === "number" && !indice.has(a.bokunProductId)) {
        indice.set(a.bokunProductId, a);
      }
    }
  }
  indices.set(idioma, indice);
  return indice;
}

function totalPara(a: ActividadListItem, personas: number): number | null {
  if (!a.precioPorGrupo) return null;
  const fila = a.preciosGrupo?.find((p) => p.personas === personas);
  return fila ? Math.round(fila.total) : null;
}

function aTourLanding(a: ActividadListItem, bokunId: number): TourLanding {
  return {
    bokunId,
    titulo: a.titulo,
    url: a.url,
    imagen: a.imagen,
    imagenAlt: a.imagenAlt,
    duracion: a.duracion,
    idiomas: a.idiomas ?? [],
    moneda: a.moneda || "EUR",
    totalDos: totalPara(a, 2),
    totalCuatro: totalPara(a, 4),
    precioDesde: a.precioDesde,
    precioPorGrupo: a.precioPorGrupo === true,
    recogida: CON_RECOGIDA.has(bokunId),
    cancelacionGratuita: a.cancelacionGratuita === true,
    horasCancelacion: typeof a.horasCancelacion === "number" ? a.horasCancelacion : null,
    opinion: OPINIONES[bokunId] ?? null,
  };
}

const RE_VARIOS_DIAS = /\b([2-9]|1\d)\s*(días|dias|days)\b/i;

/** Traslados y viajes de varios días no son tours para la página. */
function entraEnLanding(a: ActividadListItem): boolean {
  if (a.categoria === "traslados") return false;
  if (typeof a.duracionMinutos === "number" && a.duracionMinutos >= 24 * 60) return false;
  return !RE_VARIOS_DIAS.test(a.titulo) && !RE_VARIOS_DIAS.test(a.duracion ?? "");
}

function ordenarResto(a: TourLanding, b: TourLanding): number {
  const grupoA = a.totalDos !== null ? 0 : 1;
  const grupoB = b.totalDos !== null ? 0 : 1;
  if (grupoA !== grupoB) return grupoA - grupoB;
  const opA = a.opinion?.ambito === "tour" ? a.opinion.total : 0;
  const opB = b.opinion?.ambito === "tour" ? b.opinion.total : 0;
  if (opA !== opB) return opB - opA;
  const precioA = a.totalDos ?? a.precioDesde * 2;
  const precioB = b.totalDos ?? b.precioDesde * 2;
  return precioA - precioB;
}

export function obtenerLandingPrivados(idioma: IdiomaLanding, ciudad: string): SeccionLanding[] {
  const config = CONFIG[ciudad];
  if (!config) return [];
  const indice = indicePorBokun(idioma);
  const elegidos = new Set(config.flatMap((s) => s.ids));
  const secciones: SeccionLanding[] = config.map((s) => ({
    tipo: s.tipo,
    tours: s.ids
      .flatMap((id) => {
        const ficha = indice.get(id);
        return ficha ? [aTourLanding(ficha, id)] : [];
      })
      .sort(ordenarResto),
  }));

  const vistos = new Set<number>();
  const resto = new Map<TipoSeccion, TourLanding[]>();
  for (const a of obtenerListaActividadesPorCiudad(idioma, ciudad)) {
    const id = a.bokunProductId;
    if (a.proveedor !== "bokun" || a.privada !== true || typeof id !== "number") continue;
    if (elegidos.has(id) || vistos.has(id) || !entraEnLanding(a)) continue;
    vistos.add(id);
    const tipo: TipoSeccion = config.some((s) => s.tipo === "isla")
      ? "isla"
      : a.categoria === "excursionesDia"
        ? "excursiones"
        : "ciudad";
    resto.set(tipo, [...(resto.get(tipo) ?? []), aTourLanding(a, id)]);
  }
  for (const [tipo, tours] of resto) {
    tours.sort(ordenarResto);
    const seccion = secciones.find((s) => s.tipo === tipo);
    if (seccion) seccion.tours.push(...tours);
    else secciones.push({ tipo, tours });
  }
  return secciones.filter((s) => s.tours.length > 0);
}

/** Ciudades con página de destino en ese idioma (con el mínimo de tours). */
export function ciudadesConLanding(idioma: IdiomaLanding): string[] {
  return Object.keys(CONFIG).filter(
    (ciudad) =>
      obtenerLandingPrivados(idioma, ciudad).reduce((n, s) => n + s.tours.length, 0) >= MIN_TOURS_LANDING
  );
}
