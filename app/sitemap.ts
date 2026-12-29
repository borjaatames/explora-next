import type { MetadataRoute } from "next";
import { sitemapCompleto } from "@/lib/sitemapEntradas";
import { enNucleoGoogle } from "@/lib/i18n/nucleoGoogle";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.exploraspain.com";

/**
 * Sitemap que lee Google (enviado en Search Console): solo el núcleo de
 * lib/i18n/nucleoGoogle.ts. Bing recibe el completo en /sitemap-completo.xml.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapCompleto().filter((e) =>
    enNucleoGoogle(e.url.slice(SITE_URL.length) || "/")
  );
}
