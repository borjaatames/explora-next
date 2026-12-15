import type { MetadataRoute } from "next";
import { IDIOMAS_ACTIVOS, IDIOMA_DEFECTO } from "@/lib/i18n/config";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.exploraspain.com";

/**
 * Robots policy.
 *
 * - En producción (NEXT_PUBLIC_ALLOW_INDEXING="true"): permitimos indexación
 *   completa salvo rutas técnicas y declaramos el sitemap.
 * - En preview / desarrollo: bloqueamos todo el sitio para evitar que Google
 *   indexe URLs de Vercel preview o de localhost.
 *
 * Las landings SEM van con noindex en todos los idiomas activos: una entrada
 * `/<idioma>/sem/` por idioma (sin prefijo en español).
 *
 * Rastreadores de IA: no se excluye ninguno. `meta-externalagent`,
 * `meta-webindexer` y `GPTBot` estuvieron excluidos entre el 22 nov. y el
 * 15 dic. 2026 por volumen de peticiones; se reabrieron el 15 dic. 2026 por
 * decisión de Borja (pueden traer recomendaciones de asistentes de IA).
 * Norma: no añadir exclusiones de rastreadores sin que Borja lo pida.
 */
export default function robots(): MetadataRoute.Robots {
  const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";

  if (!allowIndexing) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/sem/",
          ...IDIOMAS_ACTIVOS.filter((l) => l !== IDIOMA_DEFECTO).map((l) => `/${l}/sem/`),
          "/admin/",
          "/*.backup$",
          "/*?*utm_",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
