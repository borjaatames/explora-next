import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { obtenerCiudad } from "@/lib/ciudades";
import PaginaPrivados from "@/components/privados/PaginaPrivados";
import {
  CIUDADES_CHOFER,
  faqChofer,
  obtenerConChoferDeCiudad,
  tienePaginaChofer,
  urlChoferDeCiudad,
  urlPrivadasDeCiudad,
} from "@/lib/privados";
import { hreflangAlternates, prefijoIdioma, urlActividadesDeCiudad } from "@/lib/i18n/utils";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.exploraspain.com";

type Props = { params: { lang: string; ciudad: string } };

export const dynamicParams = false;

// La página de chófer solo existe en inglés fuera del español.
export function generateStaticParams(): { lang: string; ciudad: string }[] {
  return CIUDADES_CHOFER.filter((ciudad) => tienePaginaChofer("en", ciudad)).map((ciudad) => ({ lang: "en", ciudad }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (params.lang !== "en" || !tienePaginaChofer("en", params.ciudad)) return { title: "Not found" };
  const ciudad = await obtenerCiudad("en", params.ciudad);
  if (!ciudad) return { title: "Not found" };
  const total = obtenerConChoferDeCiudad("en", params.ciudad).length;
  const titulo = `Private driver in ${ciudad.nombre}: tours by car with a chauffeur`;
  const descripcion = `${total} tours from ${ciudad.nombre} by car with a private driver, for your group only, priced per vehicle and booked direct.`;
  const url = `${SITE_URL}${urlChoferDeCiudad("en", params.ciudad)}`;
  const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
  return {
    title: titulo,
    description: descripcion,
    robots: { index: allowIndexing, follow: allowIndexing },
    alternates: {
      canonical: url,
      languages: hreflangAlternates((l) => (tienePaginaChofer(l, params.ciudad) ? urlChoferDeCiudad(l, params.ciudad) : null)),
    },
    openGraph: { type: "website", url, title: `${titulo} | ExploraSpain`, description: descripcion, siteName: "ExploraSpain", locale: "en_US" },
  };
}

export default async function PrivateDriverCityPage({ params }: Props) {
  if (params.lang !== "en" || !tienePaginaChofer("en", params.ciudad)) notFound();
  const ciudad = await obtenerCiudad("en", params.ciudad);
  if (!ciudad) notFound();
  const actividades = obtenerConChoferDeCiudad("en", params.ciudad);

  return (
    <PaginaPrivados
      idioma="en"
      titulo={`Private driver in ${ciudad.nombre}`}
      intro={`${actividades.length} tours from ${ciudad.nombre} by car with a driver, for your group only. The price is per vehicle: each card shows what it comes to per person, and the tour page gives the total for your group size.`}
      migas={[
        { label: "Home", href: prefijoIdioma("en") || "/" },
        { label: ciudad.nombre, href: ciudad.url },
        { label: "Activities", href: urlActividadesDeCiudad("en", params.ciudad) },
        { label: "Private tours", href: urlPrivadasDeCiudad("en", params.ciudad) },
        { label: "Private driver" },
      ]}
      grupos={[{ actividades }]}
      faq={faqChofer("en", actividades, ciudad.nombre)}
      enlaceRelacionado={{
        texto: `See all private tours in ${ciudad.nombre}`,
        href: urlPrivadasDeCiudad("en", params.ciudad),
      }}
    />
  );
}
