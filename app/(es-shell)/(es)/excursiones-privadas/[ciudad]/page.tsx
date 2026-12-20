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

type Props = { params: { ciudad: string } };

export const dynamicParams = false;

export function generateStaticParams(): { ciudad: string }[] {
  return ciudadesConLanding("es").map((ciudad) => ({ ciudad }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ciudad = await obtenerCiudad("es", params.ciudad);
  if (!ciudad) return { title: "No encontrado" };
  const url = `${SITE_URL}${urlLandingPrivados("es", params.ciudad)}`;
  const titulo = `Tours privados en ${ciudad.nombre} · Precio por grupo`;
  const descripcion = `Tours privados en ${ciudad.nombre} con tu propio guía y solo vuestro grupo. Precio total por grupo a la vista, reserva segura por internet y ayuda por WhatsApp.`;
  const conIngles = ciudadesConLanding("en").includes(params.ciudad);
  return {
    title: titulo,
    description: descripcion,
    robots: { index: false, follow: true },
    alternates: {
      canonical: url,
      ...(conIngles
        ? { languages: { es: url, en: `${SITE_URL}${urlLandingPrivados("en", params.ciudad)}` } }
        : {}),
    },
    openGraph: { type: "website", url, title: titulo, description: descripcion, siteName: "ExploraSpain", locale: "es_ES" },
  };
}

export default async function LandingPrivadosEsPage({ params }: Props) {
  const ciudad = await obtenerCiudad("es", params.ciudad);
  if (!ciudad) notFound();
  const secciones = obtenerLandingPrivados("es", params.ciudad);
  if (secciones.reduce((n, s) => n + s.tours.length, 0) < MIN_TOURS_LANDING) notFound();
  return <LandingPrivados idioma="es" lugar={ciudad.nombre} secciones={secciones} />;
}
