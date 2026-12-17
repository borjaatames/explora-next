import Image from "next/image";
import Link from "next/link";
import type { Idioma } from "@/lib/i18n/types";
import type { Hotel } from "@/lib/hoteles";
import { urlFotoHotel } from "@/lib/hoteles";

/**
 * Bloque «Dónde dormir» de la página de ciudad. En ES y EN enseña tres hoteles
 * y enlaza al listado; en el resto de idiomas (sin fichas de hotel) solo enlaza
 * a la guía de alojamiento por zonas. Si no hay ni hoteles ni guía, no pinta nada.
 */

type Props = {
  idioma: Idioma;
  nombreCiudad: string;
  hoteles: Hotel[];
  urlHoteles: string | null;
  urlGuia: string | null;
};

type Textos = {
  titulo: (c: string) => string;
  texto: (c: string) => string;
  verHoteles: (n: number) => string;
  guia: string;
};

const TEXTOS: Record<Idioma, Textos> = {
  es: {
    titulo: (c) => `Dónde dormir en ${c}`,
    texto: (c) => `Qué zona de ${c} encaja con tu viaje y nuestros hoteles en cada una, con fotos y datos prácticos.`,
    verHoteles: (n) => `Ver los ${n} hoteles`,
    guia: "Guía: qué zona elegir",
  },
  en: {
    titulo: (c) => `Where to stay in ${c}`,
    texto: (c) => `Which area of ${c} suits your trip and our hotels in each one, with photos and practical details.`,
    verHoteles: (n) => `See all ${n} hotels`,
    guia: "Guide: which area to choose",
  },
  de: {
    titulo: (c) => `Wo übernachten in ${c}`,
    texto: (c) => `Welche Gegend von ${c} zu deiner Reise passt, für wen sie sich eignet und welche Hotels es dort gibt.`,
    verHoteles: (n) => `Alle ${n} Hotels ansehen`,
    guia: "Ratgeber: welche Gegend passt",
  },
  fr: {
    titulo: (c) => `Où dormir à ${c}`,
    texto: (c) => `Quel secteur de ${c} convient à votre voyage, pour qui il est fait et quels hôtels s’y trouvent.`,
    verHoteles: (n) => `Voir les ${n} hôtels`,
    guia: "Guide : quel secteur choisir",
  },
  it: {
    titulo: (c) => `Dove dormire a ${c}`,
    texto: (c) => `Quale zona di ${c} fa per il tuo viaggio, per chi è adatta e quali hotel ci sono.`,
    verHoteles: (n) => `Vedi i ${n} hotel`,
    guia: "Guida: quale zona scegliere",
  },
  pt: {
    titulo: (c) => `Onde ficar em ${c}`,
    texto: (c) => `Que zona de ${c} combina com a sua viagem, para quem é indicada e que hotéis tem.`,
    verHoteles: (n) => `Ver os ${n} hotéis`,
    guia: "Guia: que zona escolher",
  },
};

export default function HotelesCiudad({ idioma, nombreCiudad, hoteles, urlHoteles, urlGuia }: Props) {
  if (!urlGuia && (!urlHoteles || hoteles.length === 0)) return null;
  const t = TEXTOS[idioma];
  const muestra = urlHoteles ? hoteles.slice(0, 3) : [];

  return (
    <section className="border-t border-piedra-200">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <h2 className="mb-2 font-fraunces text-2xl font-bold text-piedra-900 md:text-3xl">{t.titulo(nombreCiudad)}</h2>
        <p className="mb-6 max-w-3xl leading-relaxed text-piedra-600">{t.texto(nombreCiudad)}</p>

        {muestra.length > 0 ? (
          <ul className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {muestra.map((h) => {
              const foto = h.fotos[0];
              return (
                <li key={h.slug}>
                  <Link
                    href={h.url}
                    className="group block overflow-hidden rounded-lg border border-piedra-200 transition-all hover:border-anil-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-anil-500 focus-visible:ring-offset-2"
                  >
                    <span className="relative block aspect-[16/9] bg-piedra-100">
                      {foto ? (
                        <Image src={urlFotoHotel(foto.src)} alt={foto.alt} fill sizes="(min-width: 768px) 360px, 100vw" className="object-cover" />
                      ) : null}
                    </span>
                    <span className="block p-4">
                      <span className="block font-fraunces text-lg font-bold text-piedra-900 transition-colors group-hover:text-anil-700">{h.nombre}</span>
                      <span className="mt-1 block text-sm text-piedra-600">{h.lugar}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {urlHoteles && hoteles.length > 0 ? (
            <Link
              href={urlHoteles}
              className="inline-flex items-center justify-center rounded-lg bg-anil-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-anil-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-anil-500 focus-visible:ring-offset-2"
            >
              {t.verHoteles(hoteles.length)}
            </Link>
          ) : null}
          {urlGuia ? (
            <Link href={urlGuia} className="inline-flex items-center font-semibold text-anil-600 transition-colors hover:text-anil-700">
              {t.guia} →
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
