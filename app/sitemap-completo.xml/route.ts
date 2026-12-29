import { sitemapCompleto } from "@/lib/sitemapEntradas";

export const dynamic = "force-static";

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Sitemap completo para Bing y los buscadores de IA (se envía a mano en Bing
 * Webmaster Tools; robots.txt solo declara /sitemap.xml, que es el de Google).
 */
export function GET(): Response {
  const entradas = sitemapCompleto();
  const urls = entradas
    .map((e) => {
      const partes: string[] = [`<loc>${escapar(e.url)}</loc>`];
      if (e.lastModified) {
        const fecha = e.lastModified instanceof Date ? e.lastModified.toISOString() : String(e.lastModified);
        partes.push(`<lastmod>${escapar(fecha)}</lastmod>`);
      }
      if (e.changeFrequency) partes.push(`<changefreq>${e.changeFrequency}</changefreq>`);
      if (e.priority !== undefined) partes.push(`<priority>${e.priority}</priority>`);
      const idiomas = e.alternates?.languages ?? {};
      for (const [hreflang, href] of Object.entries(idiomas)) {
        if (href) partes.push(`<xhtml:link rel="alternate" hreflang="${escapar(hreflang)}" href="${escapar(String(href))}" />`);
      }
      return `<url>${partes.join("")}</url>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
