import type { Idioma } from "@/lib/i18n/types";

/** Ancla del carrusel de actividades del pie de la guía. */
export const ANCLA_RESERVAS_GUIA = "reservas-guia";

const TEXTO: Record<Idioma, string> = {
  es: "Ver entradas y tours",
  en: "See tickets and tours",
  de: "Tickets und Touren ansehen",
  fr: "Voir billets et visites",
  it: "Vedi biglietti e tour",
  pt: "Ver bilhetes e tours",
};

type Props = {
  idioma: Idioma;
};

/**
 * Botón bajo la respuesta corta que salta al bloque de reservas del final.
 * No añade actividades al texto: solo acorta el camino hasta el carrusel.
 * `data-reserva="boton-arriba"` lo mide TrackingReservasGuia en GA4.
 */
export default function BotonVerReservasGuia({ idioma }: Props) {
  return (
    <div className="bg-white">
      <div className="max-w-3xl mx-auto px-4 pt-3">
        <a
          href={`#${ANCLA_RESERVAS_GUIA}`}
          data-reserva="boton-arriba"
          className="flex w-full sm:inline-flex sm:w-auto items-center justify-center gap-2 rounded-lg bg-azafran-500 px-6 py-3 font-semibold text-piedra-900 transition-colors hover:bg-azafran-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azafran-500 focus-visible:ring-offset-2"
        >
          {TEXTO[idioma]}
          <span aria-hidden="true">↓</span>
        </a>
      </div>
    </div>
  );
}
