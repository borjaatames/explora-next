import type { MetadataRoute } from "next";
import { obtenerCiudadesConGuias, obtenerListaGuias } from "@/lib/guias";
import { obtenerListaCiudades } from "@/lib/ciudades";
import {
  obtenerListaActividades,
  obtenerCiudadesConActividades,
  urlListadoActividadesSiExiste,
} from "@/lib/actividades";
import { IDIOMAS_ACTIVOS, IDIOMA_DEFECTO } from "@/lib/i18n/config";
import {
  urlGuia,
  urlCiudad,
  urlActividad,
  urlActividadesDeCiudad,
  urlGuiasDeCiudad,
  urlIndiceGuias,
  urlIndiceCiudades,
  urlAvisoLegal,
  urlCondiciones,
  urlPrivacidad,
  urlCookies,
  urlContacto,
  prefijoIdioma,
} from "@/lib/i18n/utils";
import {
  slugParejaActividad,
  slugParejaGuia,
  slugParejaCiudad,
} from "@/lib/i18n/slugs";
import type { Idioma } from "@/lib/i18n/types";
import { rutaIndexable } from "@/lib/i18n/indexacion";
import { obtenerTodasLasAtracciones, urlAtraccionEnIdioma } from "@/lib/atracciones";
import {
  CIUDADES_CHOFER,
  IDIOMAS_CHOFER,
  obtenerCiudadesConPrivadas,
  tienePaginaChofer,
  urlChoferDeCiudad,
  urlHubPrivados,
  urlPrivadasDeCiudad,
} from "@/lib/privados";
import {
  IDIOMAS_HOTELES,
  obtenerCiudadesConHoteles,
  obtenerHotelesDeCiudad,
  urlHotelesSiExiste,
  urlHotelSiExiste,
} from "@/lib/hoteles";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.exploraspain.com";

/**
 * Devuelve el bloque hreflang `alternates.languages` para una entrada
 * del sitemap, incluyendo también x-default. Usa la convención del
 * Metadata Sitemap API de Next 14.
 *
 * Si `constructor` devuelve `null` para un idioma, ese idioma se omite
 * (caso típico: una actividad publicada solo en inglés sin pareja en
 * español). `x-default` apunta al idioma por defecto si tiene URL; en
 * caso contrario, al primer idioma con URL disponible.
 */
function alternatesPara(
  constructor: (idioma: Idioma) => string | null
): { languages: Record<string, string> } {
  const languages: Record<string, string> = {};
  for (const lang of IDIOMAS_ACTIVOS) {
    const ruta = constructor(lang);
    if (ruta !== null && rutaIndexable(ruta)) {
      languages[lang] = `${SITE_URL}${ruta}`;
    }
  }
  const rutaDefault = constructor(IDIOMA_DEFECTO);
  if (rutaDefault !== null) {
    languages["x-default"] = `${SITE_URL}${rutaDefault}`;
  } else {
    const primera = IDIOMAS_ACTIVOS.find((l) => constructor(l) !== null);
    if (primera) {
      const ruta = constructor(primera);
      if (ruta !== null) languages["x-default"] = `${SITE_URL}${ruta}`;
    }
  }
  return { languages };
}

type IdiomaActivo = (typeof IDIOMAS_ACTIVOS)[number];

/** Fecha más reciente entre `fecha_actualizacion` y `fecha` (ISO). */
function fechaDe(item: { fecha?: string; fecha_actualizacion?: string }): Date | undefined {
  const iso = item.fecha_actualizacion || item.fecha;
  if (!iso) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** La más reciente de una lista de fechas (o undefined si no hay ninguna). */
function masReciente(fechas: Array<Date | undefined>): Date | undefined {
  let max: Date | undefined;
  for (const f of fechas) if (f && (!max || f > max)) max = f;
  return max;
}

/**
 * Todas las URLs indexables (sitemap completo, para Bing y los buscadores de IA).
 * Google recibe solo el núcleo (app/sitemap.ts, lib/i18n/nucleoGoogle.ts).
 */
export function sitemapCompleto(): MetadataRoute.Sitemap {
  // Guard de indexación: si la flag no está activa (preview, staging,
  // desarrollo), devolvemos sitemap vacío. Mantiene coherencia con
  // `robots.ts`, que ya devuelve `disallow: "/"` en ese mismo caso.
  // Sin este guard, `/sitemap.xml` expone toda la arquitectura URL aunque
  // robots.txt diga disallow, lo que filtra el árbol de URLs antes de
  // tiempo a Google y a cualquier scraper que pida el endpoint.
  if (process.env.NEXT_PUBLIC_ALLOW_INDEXING !== "true") {
    return [];
  }

  // lastmod real: cada URL lleva la fecha editorial más reciente de su
  // contenido (fecha_actualizacion o fecha del .md). Los índices y listados
  // toman la más reciente de lo que enlazan. Las páginas legales no llevan
  // lastmod: no hay fecha fiable y una fecha inventada resta credibilidad.
  const entries: MetadataRoute.Sitemap = [];
  const guiasPorIdioma = new Map(
    IDIOMAS_ACTIVOS.map((l) => [l, obtenerListaGuias(l)] as const)
  );
  const actividadesPorIdioma = new Map(
    IDIOMAS_ACTIVOS.map((l) => [l, obtenerListaActividades(l)] as const)
  );
  const tieneGuias = (lang: Idioma): boolean =>
    (guiasPorIdioma.get(lang as IdiomaActivo) ?? []).length > 0;
  const fechaGuias = (lang: IdiomaActivo, ciudad?: string) =>
    masReciente(
      (guiasPorIdioma.get(lang) ?? [])
        .filter((g) => !ciudad || g.categoria === ciudad)
        .map(fechaDe)
    );
  const fechaActividades = (lang: IdiomaActivo, ciudad?: string) =>
    masReciente(
      (actividadesPorIdioma.get(lang) ?? [])
        .filter((a) => !ciudad || a.ciudad === ciudad)
        .map(fechaDe)
    );

  // ─── Rutas fijas (home, índices) ─────────────────────────────────
  for (const lang of IDIOMAS_ACTIVOS) {
    const prefijo = prefijoIdioma(lang);

    // Home
    entries.push({
      url: `${SITE_URL}${prefijo || "/"}`,
      lastModified: masReciente([fechaGuias(lang), fechaActividades(lang)]),
      changeFrequency: "weekly",
      priority: 1,
      alternates: alternatesPara((l) => prefijoIdioma(l) || "/"),
    });

    // Índice de guías (solo idiomas con alguna guía publicada)
    if (tieneGuias(lang)) {
      entries.push({
        url: `${SITE_URL}${urlIndiceGuias(lang)}`,
        lastModified: fechaGuias(lang),
        changeFrequency: "weekly",
        priority: 0.9,
        alternates: alternatesPara((l) => (tieneGuias(l) ? urlIndiceGuias(l) : null)),
      });
    }

    // Índice de ciudades
    entries.push({
      url: `${SITE_URL}${urlIndiceCiudades(lang)}`,
      lastModified: masReciente([fechaGuias(lang), fechaActividades(lang)]),
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: alternatesPara((l) => urlIndiceCiudades(l)),
    });
  }

  // ─── Páginas legales (todos los idiomas activos, con hreflang) ───
  for (const lang of ["es", "en"] as const) {
    entries.push({
      url: `${SITE_URL}${urlCondiciones(lang)}`,
      changeFrequency: "yearly",
      priority: 0.3,
      alternates: alternatesPara((l) => (l === "es" || l === "en" ? urlCondiciones(l) : null)),
    });
  }
  for (const lang of IDIOMAS_ACTIVOS) {
    entries.push({
      url: `${SITE_URL}${urlAvisoLegal(lang)}`,
      changeFrequency: "yearly",
      priority: 0.3,
      alternates: alternatesPara((l) => urlAvisoLegal(l)),
    });
    entries.push({
      url: `${SITE_URL}${urlPrivacidad(lang)}`,
      changeFrequency: "yearly",
      priority: 0.3,
      alternates: alternatesPara((l) => urlPrivacidad(l)),
    });
    entries.push({
      url: `${SITE_URL}${urlCookies(lang)}`,
      changeFrequency: "yearly",
      priority: 0.3,
      alternates: alternatesPara((l) => urlCookies(l)),
    });
  }

  // ─── Página de contacto (todos los idiomas activos, con hreflang) ─
  for (const lang of IDIOMAS_ACTIVOS) {
    entries.push({
      url: `${SITE_URL}${urlContacto(lang)}`,
      changeFrequency: "yearly",
      priority: 0.5,
      alternates: alternatesPara((l) => urlContacto(l)),
    });
  }

  // "Sobre nosotros" (solo español por ahora — pendiente de Sprint
  // C-about-final). El About EN sí existe en /en/about, pero el sitemap
  // aún no lo incluye porque el handoff recomienda completar Fase C antes
  // de tocar canonicales SEO.
  const paginasFijasEs: Array<[string, number, "monthly" | "yearly"]> = [
    ["/sobre-nosotros", 0.6, "monthly"],
    ["/proveedores", 0.4, "monthly"],
    ["/planificador", 0.6, "monthly"],
    ["/cruceros", 0.6, "monthly"],
    ["/en/cruise-excursions", 0.6, "monthly"],
  ];
  for (const [path, priority, changeFrequency] of paginasFijasEs) {
    entries.push({
      url: `${SITE_URL}${path}`,
      changeFrequency,
      priority,
    });
  }

  // ─── Guías de cada idioma activo ─────────────────────────────────
  for (const lang of IDIOMAS_ACTIVOS) {
    const guias = obtenerListaGuias(lang);
    for (const guia of guias) {
      entries.push({
        url: `${SITE_URL}${guia.url}`,
        lastModified: fechaDe(guia),
        changeFrequency: "monthly",
        priority: 0.8,
        alternates: alternatesPara((l) => {
          const slugPareja = slugParejaGuia(
            lang,
            guia.categoria,
            guia.slug,
            l
          );
          return slugPareja
            ? urlGuia(l, guia.categoria, slugPareja)
            : null;
        }),
      });
    }
  }

  // ─── Ciudades de cada idioma activo ──────────────────────────────
  for (const lang of IDIOMAS_ACTIVOS) {
    const ciudades = obtenerListaCiudades(lang);
    for (const ciudad of ciudades) {
      entries.push({
        url: `${SITE_URL}${ciudad.url}`,
        lastModified: masReciente([
          fechaGuias(lang, ciudad.slug),
          fechaActividades(lang, ciudad.slug),
        ]),
        changeFrequency: "monthly",
        priority: 0.85,
        alternates: alternatesPara((l) => {
          const slugPareja = slugParejaCiudad(lang, ciudad.slug, l);
          return slugPareja ? urlCiudad(l, slugPareja) : null;
        }),
      });
    }
  }

  // ─── Listados de actividades por ciudad ──────────────────────────
  for (const lang of IDIOMAS_ACTIVOS) {
    const ciudadesConActividades = obtenerCiudadesConActividades(lang);
    for (const ciudad of ciudadesConActividades) {
      entries.push({
        url: `${SITE_URL}${urlActividadesDeCiudad(lang, ciudad)}`,
        lastModified: fechaActividades(lang, ciudad),
        changeFrequency: "weekly",
        priority: 0.8,
        alternates: alternatesPara((l) => urlListadoActividadesSiExiste(l, ciudad)),
      });
    }
  }

  // ─── Excursiones privadas: hub y páginas por ciudad (todos los idiomas) ──────
  const ciudadesPrivadas = new Map<Idioma, Set<string>>(
    IDIOMAS_ACTIVOS.map((l) => [l, new Set(obtenerCiudadesConPrivadas(l).map((c) => c.ciudad))])
  );
  const privadasSiExiste = (l: Idioma, ciudad: string): string | null =>
    ciudadesPrivadas.get(l)?.has(ciudad) ? urlPrivadasDeCiudad(l, ciudad) : null;
  for (const lang of IDIOMAS_ACTIVOS) {
    entries.push({
      url: `${SITE_URL}${urlHubPrivados(lang)}`,
      lastModified: fechaActividades(lang),
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: alternatesPara((l) => urlHubPrivados(l)),
    });
    for (const ciudad of Array.from(ciudadesPrivadas.get(lang) ?? [])) {
      entries.push({
        url: `${SITE_URL}${urlPrivadasDeCiudad(lang, ciudad)}`,
        lastModified: fechaActividades(lang, ciudad),
        changeFrequency: "weekly",
        priority: 0.8,
        alternates: alternatesPara((l) => privadasSiExiste(l, ciudad)),
      });
    }
  }

  // ─── Chófer privado: página por ciudad (ES y EN) ─────────────────────────
  for (const lang of IDIOMAS_CHOFER) {
    for (const ciudad of CIUDADES_CHOFER) {
      const ruta = tienePaginaChofer(lang, ciudad) ? urlChoferDeCiudad(lang, ciudad) : null;
      if (!ruta) continue;
      entries.push({
        url: `${SITE_URL}${ruta}`,
        lastModified: fechaActividades(lang, ciudad),
        changeFrequency: "weekly",
        priority: 0.8,
        alternates: alternatesPara((l) => (tienePaginaChofer(l, ciudad) ? urlChoferDeCiudad(l, ciudad) : null)),
      });
    }
  }

  // ─── Hoteles: listado por ciudad y ficha de cada hotel (ES y EN) ─────────
  for (const lang of IDIOMAS_HOTELES) {
    for (const ciudad of obtenerCiudadesConHoteles(lang)) {
      const hoteles = obtenerHotelesDeCiudad(lang, ciudad);
      const masReciente = hoteles.map((h) => h.fecha).sort().pop();
      entries.push({
        url: `${SITE_URL}${urlHotelesSiExiste(lang, ciudad)}`,
        lastModified: masReciente ? new Date(masReciente) : undefined,
        changeFrequency: "monthly",
        priority: 0.7,
        alternates: alternatesPara((l) => urlHotelesSiExiste(l, ciudad)),
      });
      for (const h of hoteles) {
        entries.push({
          url: `${SITE_URL}${h.url}`,
          lastModified: new Date(h.fecha),
          changeFrequency: "monthly",
          priority: 0.6,
          alternates: alternatesPara((l) => urlHotelSiExiste(l, ciudad, h.slug)),
        });
      }
    }
  }

  // ─── Listados de guías por ciudad ────────────────────────────────
  // Solo existen (y son pareja) en los idiomas con guías en esa ciudad.
  const ciudadesConGuiasPorIdioma = new Map(
    IDIOMAS_ACTIVOS.map(
      (l) => [l, new Set(obtenerCiudadesConGuias(l).map((c) => c.ciudad))] as const
    )
  );
  const guiasDeCiudadSiExiste = (l: Idioma, ciudad: string): string | null =>
    ciudadesConGuiasPorIdioma.get(l as IdiomaActivo)?.has(ciudad)
      ? urlGuiasDeCiudad(l, ciudad)
      : null;
  for (const lang of IDIOMAS_ACTIVOS) {
    const ciudadesConGuias = obtenerCiudadesConGuias(lang);
    for (const { ciudad } of ciudadesConGuias) {
      entries.push({
        url: `${SITE_URL}${urlGuiasDeCiudad(lang, ciudad)}`,
        lastModified: fechaGuias(lang, ciudad),
        changeFrequency: "weekly",
        priority: 0.8,
        alternates: alternatesPara((l) => guiasDeCiudadSiExiste(l, ciudad)),
      });
    }
  }

  // ─── Páginas de atracción ───────────────────────────────────────
  for (const lang of IDIOMAS_ACTIVOS) {
    for (const { ciudad, slugEs, url } of obtenerTodasLasAtracciones(lang)) {
      entries.push({
        url: `${SITE_URL}${url}`,
        lastModified: fechaActividades(lang, ciudad),
        changeFrequency: "weekly",
        priority: 0.8,
        alternates: alternatesPara((l) => urlAtraccionEnIdioma(l, slugEs)),
      });
    }
  }

  // ─── Fichas de actividad ─────────────────────────────────────────
  for (const lang of IDIOMAS_ACTIVOS) {
    const actividades = obtenerListaActividades(lang);
    for (const actividad of actividades) {
      if (actividad.indexar === false) continue;
      entries.push({
        url: `${SITE_URL}${actividad.url}`,
        lastModified: fechaDe(actividad),
        changeFrequency: "monthly",
        priority: 0.75,
        alternates: alternatesPara((l) => {
          const slugPareja = slugParejaActividad(
            lang,
            actividad.ciudad,
            actividad.slug,
            l
          );
          return slugPareja
            ? urlActividad(l, actividad.ciudad, slugPareja)
            : null;
        }),
      });
    }
  }

  // Fuera las URLs con noindex (alemán salvo islas y fichas; en FR/IT/PT todo
  // salvo home, fichas, listados y guías): ver lib/i18n/indexacion.ts.
  return entries.filter((e) =>
    rutaIndexable(e.url.slice(SITE_URL.length) || "/")
  );
}
