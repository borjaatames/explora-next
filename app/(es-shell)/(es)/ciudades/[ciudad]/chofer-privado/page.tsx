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
import { hreflangAlternates, urlActividadesDeCiudad } from "@/lib/i18n/utils";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.exploraspain.com";

type Props = { params: { ciudad: string } };

export const dynamicParams = false;

export function generateStaticParams(): { ciudad: string }[] {
  return CIUDADES_CHOFER.filter((ciudad) => tienePaginaChofer("es", ciudad)).map((ciudad) => ({ ciudad }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ciudad = await obtenerCiudad("es", params.ciudad);
  if (!ciudad || !tienePaginaChofer("es", params.ciudad)) return { title: "Página no encontrada" };
  const total = obtenerConChoferDeCiudad("es", params.ciudad).length;
  const titulo = `Chófer privado en ${ciudad.nombre}: excursiones en coche con conductor`;
  const descripcion = `${total} excursiones con coche y chófer privado desde ${ciudad.nombre}, solo para tu grupo, con precio por vehículo y reserva directa.`;
  const url = `${SITE_URL}${urlChoferDeCiudad("es", params.ciudad)}`;
  const allowIndexing = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
  return {
    title: titulo,
    description: descripcion,
    robots: { index: allowIndexing, follow: allowIndexing },
    alternates: {
      canonical: url,
      languages: hreflangAlternates((l) => (tienePaginaChofer(l, params.ciudad) ? urlChoferDeCiudad(l, params.ciudad) : null)),
    },
    openGraph: { type: "website", url, title: `${titulo} | ExploraSpain`, description: descripcion, siteName: "ExploraSpain", locale: "es_ES" },
  };
}

export default async function ChoferPrivadoCiudadPage({ params }: Props) {
  const ciudad = await obtenerCiudad("es", params.ciudad);
  if (!ciudad || !tienePaginaChofer("es", params.ciudad)) notFound();
  const actividades = obtenerConChoferDeCiudad("es", params.ciudad);

  return (
    <PaginaPrivados
      idioma="es"
      titulo={`Chófer privado en ${ciudad.nombre}`}
      intro={`${actividades.length} excursiones en coche con conductor desde ${ciudad.nombre}, solo para tu grupo. El precio es por vehículo: en cada tarjeta ves lo que sale por persona y en la ficha, el total según cuántos seáis.`}
      migas={[
        { label: "Inicio", href: "/" },
        { label: ciudad.nombre, href: ciudad.url },
        { label: "Actividades", href: urlActividadesDeCiudad("es", params.ciudad) },
        { label: "Excursiones privadas", href: urlPrivadasDeCiudad("es", params.ciudad) },
        { label: "Chófer privado" },
      ]}
      grupos={[{ actividades }]}
      faq={faqChofer("es", actividades, ciudad.nombre)}
      enlaceRelacionado={{
        texto: `Ver todas las excursiones privadas en ${ciudad.nombre}`,
        href: urlPrivadasDeCiudad("es", params.ciudad),
      }}
    />
  );
}
