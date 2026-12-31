import type { Idioma } from "@/lib/i18n/types";

export function urlPrivadasDeCiudad(idioma: Idioma, ciudad: string): string {
  return idioma === "es"
    ? `/ciudades/${ciudad}/excursiones-privadas`
    : `/${idioma}/cities/${ciudad}/private-tours`;
}

export function urlHubPrivados(idioma: Idioma): string {
  return idioma === "es" ? "/excursiones-privadas" : `/${idioma}/private-tours`;
}

/** Página «chófer privado» de una ciudad: solo existe en español e inglés. */
export function urlChoferDeCiudad(idioma: Idioma, ciudad: string): string | null {
  if (idioma === "es") return `/ciudades/${ciudad}/chofer-privado`;
  if (idioma === "en") return `/en/cities/${ciudad}/private-driver`;
  return null;
}
