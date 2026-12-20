"use client";

import { useEffect } from "react";
import { track } from "@vercel/analytics";
import { urlWhatsApp } from "@/lib/contacto";
import { llegadaDeLaVisita, mensajeConReferencia } from "@/lib/referenciaAnuncio";

type Proveedor = "getyourguide" | "viator" | "bokun" | "whatsapp" | "iberostar" | "ficha";

/**
 * Cuenta los clics de reserva en Vercel Web Analytics (evento personalizado
 * «Reserva clic»), sin cookies: incluye a quien rechaza el banner, que GA4
 * casi no ve. Vercel guarda la ruta de la página con cada evento, así que
 * bastan dos propiedades (el plan Pro admite dos):
 *   - proveedor: getyourguide | viator | bokun | whatsapp | iberostar (hoteles,
 *     enlace directo o de CJ) | ficha (guía → ficha)
 *   - posicion: valor de `data-reserva` si lo hay; si no, «barra» cuando el
 *     enlace está dentro de un elemento fijo (barras de móvil) o «pagina».
 *
 * Además, la primera vez que el visitante toca dentro del calendario de GYG
 * o de Bókun (iframes de otro dominio, donde no llegan los clics) se envía
 * «Widget interaccion» con el proveedor y posicion «widget». Se detecta
 * porque la ventana pierde el foco y el elemento activo pasa a ser el iframe.
 *
 * Los enlaces a una ficha que no son de reserva (portada, listados, páginas
 * de ciudad y de atracción, fichas relacionadas) se cuentan aparte, como
 * «Ficha clic», para no inflar «Reserva clic». Propiedades:
 *   - origen: portada | listado | atraccion | ciudad | privados | anuncio | ficha | guia | otro
 *   - posicion: «barra» si el enlace está en un elemento fijo; si no, «pagina».
 *
 * Los clics de WhatsApp van además a GA4 como `click_whatsapp` (conversión
 * de Google Ads para las privadas, que se venden hablando) y el mensaje
 * lleva la referencia de la campaña de llegada, si la hay. Se hace en fase
 * de burbuja, después de que el botón flotante reescriba su enlace. La
 * primera interacción con el calendario de Bókun va a GA4 como
 * `inicio_reserva_bokun`.
 *
 * Un único listener delegado en captura: no toca ningún componente ni la
 * composición de la página. Las visitas internas y los robots de medición
 * se descartan en el `beforeSend` de AnaliticaVercel, que también filtra
 * los eventos.
 */
/** Dominios de los enlaces de afiliado de CJ (Iberostar). */
const CJ_HOSTS = ["anrdoezrs.net", "dpbolvw.net", "jdoqocy.com", "kqzyfj.com", "tkqlhce.com"];

function proveedorDe(href: string): Proveedor | null {
  let url: URL;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return null;
  }
  const host = url.hostname;
  if (host.endsWith("getyourguide.com") || host.endsWith("getyourguide.es")) return "getyourguide";
  if (host.endsWith("viator.com")) return "viator";
  if (host.endsWith("bokun.io")) return "bokun";
  if (host === "wa.me" || host.endsWith("whatsapp.com")) return "whatsapp";
  if (host.endsWith("iberostar.com") || CJ_HOSTS.some((h) => host.endsWith(h))) return "iberostar";
  if (host === window.location.hostname && /\/(actividades|activities)\//.test(url.pathname)) {
    return "ficha";
  }
  return null;
}

type OrigenFicha =
  | "portada"
  | "listado"
  | "atraccion"
  | "ciudad"
  | "privados"
  | "anuncio"
  | "ficha"
  | "guia"
  | "otro";

const PREFIJO_IDIOMA = /^\/(?:en|de|fr|it|pt)(?=\/|$)/;

/** Ruta de una ficha concreta (no un listado ni una categoría). */
function esRutaFicha(ruta: string): boolean {
  return /\/(?:actividades|activities)\/(?!c\/)[^/]+\/?$/.test(ruta);
}

function origenDe(ruta: string): OrigenFicha {
  const sinIdioma = ruta.replace(PREFIJO_IDIOMA, "") || "/";
  if (sinIdioma === "/") return "portada";
  if (/^\/(?:ciudades|cities)\/[^/]+\/(?:atracciones|attractions)(?:\/|$)/.test(sinIdioma)) {
    return "atraccion";
  }
  if (/^\/(?:ciudades|cities)\/[^/]+\/(?:excursiones-privadas|private-tours)(?:\/|$)/.test(sinIdioma)) {
    return "privados";
  }
  // Páginas de destino de Google Ads (lib/landingPrivados).
  if (/^\/(?:excursiones-privadas|private-tours)\/[^/]+\/?$/.test(sinIdioma)) return "anuncio";
  if (esRutaFicha(sinIdioma)) return "ficha";
  if (/^\/(?:ciudades|cities)\/[^/]+\/(?:actividades|activities)(?:\/|$)/.test(sinIdioma)) {
    return "listado";
  }
  if (/^\/(?:ciudades|cities)\/[^/]+\/?$/.test(sinIdioma)) return "ciudad";
  if (/^\/(?:guias|guides)(?:\/|$)/.test(sinIdioma)) return "guia";
  return "otro";
}

type Gtag = (comando: "event", nombre: string, parametros: Record<string, unknown>) => void;

function enviarAGa4(nombre: string, parametros: Record<string, unknown>): void {
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  if (typeof gtag === "function") gtag("event", nombre, parametros);
}

function estaEnElementoFijo(elemento: Element): boolean {
  let actual: Element | null = elemento;
  while (actual && actual !== document.body) {
    if (window.getComputedStyle(actual).position === "fixed") return true;
    actual = actual.parentElement;
  }
  return false;
}

export default function MedicionReservas() {
  useEffect(() => {
    function alClick(evento: MouseEvent) {
      const objetivo = evento.target;
      if (!(objetivo instanceof Element)) return;
      const enlace = objetivo.closest<HTMLAnchorElement>("a[href]");
      if (!enlace) return;
      const proveedor = proveedorDe(enlace.getAttribute("href") ?? "");
      if (!proveedor) return;
      // Un enlace a otra ficha solo cuenta si está marcado como reserva
      // (guías); los enlaces internos normales no son clics de reserva.
      const marcado = enlace.closest<HTMLElement>("[data-reserva]");
      if (proveedor === "ficha" && !marcado) {
        const destino = new URL(enlace.href, window.location.href).pathname;
        if (!esRutaFicha(destino) || destino === window.location.pathname) return;
        track("Ficha clic", {
          origen: origenDe(window.location.pathname),
          posicion: estaEnElementoFijo(enlace) ? "barra" : "pagina",
        });
        return;
      }
      const posicion = marcado?.dataset.reserva ?? (estaEnElementoFijo(enlace) ? "barra" : "pagina");
      track("Reserva clic", { proveedor, posicion });
    }
    // Campaña de llegada: se lee una vez, en la primera página de la visita.
    const { referencia } = llegadaDeLaVisita();
    function alClickWhatsApp(evento: MouseEvent) {
      const objetivo = evento.target;
      if (!(objetivo instanceof Element)) return;
      const enlace = objetivo.closest<HTMLAnchorElement>("a[href]");
      if (!enlace || proveedorDe(enlace.getAttribute("href") ?? "") !== "whatsapp") return;
      const url = new URL(enlace.href, window.location.href);
      const mensaje = url.searchParams.get("text");
      if (url.hostname === "wa.me" && mensaje) {
        enlace.href = urlWhatsApp(mensajeConReferencia(mensaje, referencia));
      }
      const marcado = enlace.closest<HTMLElement>("[data-reserva]");
      enviarAGa4("click_whatsapp", {
        posicion: marcado?.dataset.reserva ?? (estaEnElementoFijo(enlace) ? "flotante" : "pagina"),
        pagina: window.location.pathname,
        ...(referencia ? { referencia } : {}),
      });
    }
    const widgetsTocados = new Set<HTMLIFrameElement>();
    function alPerderFoco() {
      // El foco pasa al iframe justo después del blur.
      window.setTimeout(() => {
        const activo = document.activeElement;
        if (!(activo instanceof HTMLIFrameElement) || widgetsTocados.has(activo)) return;
        const src = activo.src;
        const proveedor: Proveedor | null = src.includes("getyourguide.com")
          ? "getyourguide"
          : src.includes("bokun.io")
            ? "bokun"
            : null;
        if (!proveedor) return;
        widgetsTocados.add(activo);
        track("Widget interaccion", { proveedor, posicion: "widget" });
        if (proveedor === "bokun") {
          enviarAGa4("inicio_reserva_bokun", {
            pagina: window.location.pathname,
            ...(referencia ? { referencia } : {}),
          });
        }
      }, 0);
    }

    document.addEventListener("click", alClick, { capture: true });
    document.addEventListener("click", alClickWhatsApp);
    window.addEventListener("blur", alPerderFoco);
    return () => {
      document.removeEventListener("click", alClick, { capture: true });
      document.removeEventListener("click", alClickWhatsApp);
      window.removeEventListener("blur", alPerderFoco);
    };
  }, []);

  return null;
}
