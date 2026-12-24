/**
^ * <title> de guías y fichas sin pasar de ~70 caracteres (Bing marca «Title too
 * long» por encima de 70). La plantilla raíz añade « | ExploraSpain» (15).
 *
 * Orden: metaTitle o título si caben con la plantilla; si no, la parte
 * principal (antes de «:») más la primera idea de la segunda parte; si aun
 * así no cabe, el título sin plantilla (title.absolute) recortado.
 */

const SUFIJO = 15;
const MAX = 70;

export type TituloSeo = string | { absolute: string };

function cortarPalabra(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  return texto
    .slice(0, max)
    .replace(/[\s,;:(–—-]+\S*$/, "")
    // Sin palabras de enlace colgando al final («… con», «… and», «… mit»).
    .replace(/(\s+(y|e|o|con|de|del|la|el|en|a|al|para|por|and|with|of|the|to|from|in|et|avec|du|des|le|les|au|und|mit|von|zum|zur|der|die|das|ed|il|lo|da|di|com|do|dos))+$/i, "")
    .replace(/[\s,;:(–—-]+$/, "");
}

export function tituloSeoGuia(titulo: string, metaTitle?: string): TituloSeo {
  const base = (metaTitle ?? titulo).trim();
  if (base.length + SUFIJO <= MAX) return base;

  const i = base.search(/[:?]/);
  if (i > 12) {
    const principal = base.slice(0, i + (base[i] === "?" ? 1 : 0)).trim();
    const resto = base.slice(i + 1).trim();
    // Añade ideas de la segunda parte (separadas por comas) mientras quepan.
    const ideas = base[i] === ":" ? resto.split(/,|\(/).map((x) => x.trim()).filter(Boolean) : [];
    let conIdeas = principal;
    for (let n = 0; n < ideas.length; n++) {
      const prueba = `${principal}: ${ideas.slice(0, n + 1).join(", ")}`;
      if (prueba.length + SUFIJO > MAX) break;
      conIdeas = prueba;
    }
    if (conIdeas !== principal && conIdeas.length + SUFIJO <= MAX) return conIdeas;
    // Si no cabe ninguna idea entera, mejor el título recortado que solo la
    // parte principal: «Las Galletas» a secas se repetía en varias fichas
    // (Semrush: 401 títulos duplicados, 24-12-2026).
    const recortado = cortarPalabra(base, MAX - SUFIJO);
    if (recortado.length > principal.length + 8) return recortado;
    if (principal.length + SUFIJO <= MAX) return principal;
  }
  return { absolute: cortarPalabra(base, MAX) };
}
