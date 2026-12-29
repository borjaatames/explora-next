/**
 * Middleware de internacionalización.
 *
 * INVARIANTE CRÍTICA — leer antes de modificar:
 *
 *   Este middleware NUNCA reescribe URLs explícitas distintas de "/".
 *
 *   Cualquier URL distinta de la home se sirve EXACTAMENTE en el idioma
 *   que su path dicta:
 *     - URL con prefijo `/en/...` → contenido EN.
 *     - URL sin prefijo (`/ciudades/...`, `/guias/...`, etc.) → contenido ES.
 *
 *   La auto-detección de idioma por cookie/Accept-Language SOLO se aplica
 *   en la home ("/"). Esto es deliberado: una URL profunda es siempre
 *   intención explícita del usuario (click en LanguageSwitcher, link
 *   compartido, navegación interna), y reescribirla rompe:
 *     - El switcher de idioma (cookie EN forzaba que cualquier vuelta a
 *       /ciudades/... fuese reescrita como /en/ciudades/... → 404).
 *     - El sharing de links entre usuarios con preferencias distintas.
 *     - El SEO: Googlebot ES no debe ser redirigido a /en por su
 *       Accept-Language.
 *
 *   Histórico del bug: hasta el 4 mayo 2026, el caso 2 aplicaba redirect
 *   por cookie a TODA URL sin prefijo. El switcher generaba el href
 *   correcto, pero el middleware lo secuestraba antes de llegar al SSG.
 *   Diagnóstico y fix: handoff-exploraspain-2026-05-04-noche-cierre.md.
 *
 *   Si necesitas redirigir una URL profunda por motivos no relacionados
 *   con idioma (canonicalización de slugs, A/B testing, etc.), hazlo en
 *   un middleware aparte o en `next.config.js > redirects`. NO añadas
 *   excepciones al guard del caso 2.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  IDIOMAS_ACTIVOS,
  IDIOMA_DEFECTO,
  IDIOMAS_CONFIGURADOS,
  COOKIE_LOCALE,
  esIdiomaActivo,
} from "@/lib/i18n/config";
import type { Idioma } from "@/lib/i18n/types";
import { rutaIndexable } from "@/lib/i18n/indexacion";
import { enNucleoGoogle } from "@/lib/i18n/nucleoGoogle";

/**
 * Excluye assets, API y archivos estáticos del middleware.
 * Lo que pase por aquí va a ser tratado como una ruta de página.
 */
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)",
  ],
};

/**
 * Idioma de la home según el idioma principal del navegador:
 *   - español y lenguas de España → español;
 *   - alemán, francés, italiano y portugués (Portugal y Brasil) → su idioma
 *     (decisión de Borja, 2-11-2026; antes FR/IT iban a inglés y PT a español);
 *   - cualquier otro → inglés.
 * Sin cabecera Accept-Language → español.
 */
const IDIOMAS_A_ESPANOL = new Set(["es", "ca", "gl", "eu"]);
const IDIOMAS_PROPIOS: ReadonlySet<string> = new Set(["de", "fr", "it", "pt"]);

function detectarIdiomaNavegador(req: NextRequest): Idioma {
  const acceptLanguage = req.headers.get("accept-language");
  if (!acceptLanguage) return IDIOMA_DEFECTO;
  // accept-language tipo "de-DE,de;q=0.9,en;q=0.8": manda el primero.
  const principal = acceptLanguage.split(",")[0].split(";")[0].trim().toLowerCase().split("-")[0];
  if (!principal || principal === "*") return IDIOMA_DEFECTO;
  if (IDIOMAS_A_ESPANOL.has(principal)) return "es";
  if (IDIOMAS_PROPIOS.has(principal)) return principal as Idioma;
  return "en";
}

/**
 * Extrae el primer segmento del pathname si es un código de idioma de 2 letras
 * configurado, sea o no activo. Sirve para detectar URLs como /en/... aunque
 * "en" no esté todavía en IDIOMAS_ACTIVOS.
 */
function extraerIdiomaDePath(pathname: string): Idioma | null {
  const segmento = pathname.split("/")[1];
  if (!segmento) return null;
  if ((IDIOMAS_CONFIGURADOS as readonly string[]).includes(segmento)) {
    return segmento as Idioma;
  }
  return null;
}

/**
 * Construye la URL de destino de un redirect conservando la query
 * (?gclid, ?utm_*, ?interno=1…). `new URL(path, req.url)` la pierde y
 * eso rompía la atribución de Google Ads en las visitas a la home.
 */
function destinoConQuery(path: string, req: NextRequest): URL {
  const destino = new URL(path, req.url);
  destino.search = req.nextUrl.search;
  return destino;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // CANONICALIZACIÓN DE HOST: apex (sin www) → www con 301.
  // El canónico de todo el sitio es www.exploraspain.com (lib/i18n/utils.ts),
  // pero el apex respondía 200 y Google indexaba las dos versiones, partiendo
  // la autoridad. Redirigimos SOLO el apex exacto: no afecta a *.vercel.app
  // (previews) ni a localhost (desarrollo) ni crea bucle con www.
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (host === "exploraspain.com") {
    const url = req.nextUrl.clone();
    url.protocol = "https:";
    url.host = "www.exploraspain.com";
    url.port = "";
    return NextResponse.redirect(url, 301);
  }

  // Todas las rutas del sitio van en minúsculas: /CIUDADES/madrid devolvía
  // 200 con contenido duplicado. Los archivos con punto no pasan por aquí.
  if (/[A-Z]/.test(pathname)) {
    return NextResponse.redirect(destinoConQuery(pathname.toLowerCase(), req), 301);
  }
  const idiomaEnPath = extraerIdiomaDePath(pathname);

  // CASO 1: la URL ya lleva un código de idioma como prefijo.
  if (idiomaEnPath) {
    // 1a. El idioma de la URL es español: redirect a la versión sin prefijo
    //     (canonicalización: /es/guias -> /guias).
    if (idiomaEnPath === IDIOMA_DEFECTO) {
      const restoPath = pathname.replace(/^\/es/, "") || "/";
      return NextResponse.redirect(destinoConQuery(restoPath, req), 308);
    }

    // 1b. El idioma de la URL no está activo todavía: redirect a la home
    //     española. Útil mientras solo está activo "es".
    if (!esIdiomaActivo(idiomaEnPath)) {
      return NextResponse.redirect(destinoConQuery("/", req), 307);
    }

    // 1c. El idioma de la URL está activo: dejar pasar y guardar cookie.
    const res = NextResponse.next();
    res.cookies.set(COOKIE_LOCALE, idiomaEnPath, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    // Páginas DE fuera del índice (ver lib/i18n/indexacion.ts).
    if (!rutaIndexable(pathname)) {
      res.headers.set("X-Robots-Tag", "noindex, follow");
    } else if (!enNucleoGoogle(pathname)) {
      // Fuera del núcleo para Google, pero visible para Bing e IA.
      res.headers.set("X-Robots-Tag", "googlebot: noindex, follow");
    }
    return res;
  }

  // CASO 2: la URL no lleva prefijo de idioma → es contenido en español.
  //
  // Ver INVARIANTE CRÍTICA al inicio del archivo: la auto-detección SOLO
  // se aplica en la home. Cualquier otra URL ES sin prefijo es intención
  // explícita y se sirve tal cual.
  if (pathname !== "/") {
    const res = NextResponse.next();
    // Fuera del núcleo para Google (lib/i18n/nucleoGoogle.ts), visible para Bing e IA.
    if (!enNucleoGoogle(pathname)) {
      res.headers.set("X-Robots-Tag", "googlebot: noindex, follow");
    }
    return res;
  }

  // En home: respetar cookie explícita, después detectar por navegador.
  const cookiePreferido = req.cookies.get(COOKIE_LOCALE)?.value;
  if (cookiePreferido && esIdiomaActivo(cookiePreferido)) {
    if (cookiePreferido !== IDIOMA_DEFECTO) {
      return NextResponse.redirect(destinoConQuery(`/${cookiePreferido}`, req), 307);
    }
    // cookie es "es" → dejar pasar tal cual.
    return NextResponse.next();
  }

  // Sin cookie: detectar idioma del navegador. Los bots (Googlebot, Bingbot,
  // OAI-SearchBot, PerplexityBot…) reciben siempre la home ES que piden:
  // redirigirlos por Accept-Language les esconde la URL `/`.
  const ua = req.headers.get("user-agent") ?? "";
  const esBot = /bot|crawler|spider|slurp|crawl|preview|facebookexternalhit|bingpreview/i.test(ua);
  const idiomaNavegador = esBot ? IDIOMA_DEFECTO : detectarIdiomaNavegador(req);

  if (
    idiomaNavegador !== IDIOMA_DEFECTO &&
    (IDIOMAS_ACTIVOS as readonly string[]).includes(idiomaNavegador)
  ) {
    const res = NextResponse.redirect(destinoConQuery(`/${idiomaNavegador}`, req), 307);
    res.cookies.set(COOKIE_LOCALE, idiomaNavegador, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return res;
  }

  // Navegador en español o no detectable → home ES tal cual.
  return NextResponse.next();
}
