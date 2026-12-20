import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { obtenerCiudad } from "@/lib/ciudades";
import LandingPrivados from "@/components/privados/LandingPrivados";
import {
  ciudadesConLanding,
  MIN_TOURS_LANDING,
  obtenerLandingPrivados,
  urlLandingPrivados,
} from "@/lib/landingPrivados";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.exploraspain.com";

type Props = { params: { lang: string; ciudad: string } };

export const dynamicParams = false;

/** Páginas de destino de los anuncios: solo en inglés fuera del español. */
export function generateStaticParams(): { lang: string; ciudad: string }[] {
  return ciudadesConLanding("en").map((ciudad) => ({ lang: "en", ciudad }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (params.lang !== "en") return { title: "Not found" };
  const ciudad = await obtenerCiudad("en", params.ciudad);
  if (!ciudad) return { title: "Not found" };
  const url = `${SITE_URL}${urlLandingPrivados("en", params.ciudad)}`;
  const titulo = `Private Tours in ${ciudad.nombre} · Price per Group`;
  const descripcion = `Private tours in ${ciudad.nombre} with your own guide, just your group. Total price per group shown upfront, secure online booking and help on WhatsApp.`;
  const conEspanol = ciudadesConLanding("es").includes(params.ciudad);
  return {
    title: titulo,
    description: descripcion,
    robots: { index: false, follow: true },
    alternates: {
      canonical: url,
      ...(conEspanol
        ? { languages: { en: url, es: `${SITE_URL}${urlLandingPrivados("es", params.ciudad)}` } }
        : {}),
    },
    openGraph: { type: "website", url, title: titulo, description: descripcion, siteName: "ExploraSpain", locale: "en_GB" },
  };
}

export default async function LandingPrivadosEnPage({ params }: Props) {
  if (params.lang !== "en") notFound();
  const ciudad = await obtenerCiudad("en", params.ciudad);
  if (!ciudad) notFound();
  const secciones = obtenerLandingPrivados("en", params.ciudad);
  if (secciones.reduce((n, s) => n + s.tours.length, 0) < MIN_TOURS_LANDING) notFound();
  return <LandingPrivados idioma="en" lugar={ciudad.nombre} secciones={secciones} />;
}
