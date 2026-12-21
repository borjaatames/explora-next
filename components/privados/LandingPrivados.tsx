import Image from "next/image";
import Link from "next/link";
import type { PreguntaFrecuente } from "@/lib/actividades";
import { urlWhatsApp } from "@/lib/contacto";
import type { IdiomaLanding, Opinion, SeccionLanding, TipoSeccion, TourLanding } from "@/lib/landingPrivados";
import FaqActividad from "@/components/FaqActividad";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.exploraspain.com";
const ANCLA_TOURS = "tours";

type Textos = {
  locale: string;
  titulo: (lugar: string) => string;
  intro: string;
  ventajas: ReadonlyArray<string>;
  verTours: string;
  preguntarWhatsApp: string;
  seccion: Record<TipoSeccion, (lugar: string) => string>;
  paraDos: string;
  paraCuatro: string;
  totalGrupo: string;
  desde: string;
  porGrupo: string;
  porPersona: string;
  recogida: string;
  cancelacion: (horas: number | null) => string;
  guia: (idiomas: string) => string;
  nombresIdioma: Record<string, string>;
  opinion: (o: Opinion, locale: string) => string;
  verFechas: string;
  ayudaTitulo: string;
  ayudaTexto: string;
  ayudaBoton: string;
  mensajeWhatsApp: (lugar: string) => string;
  pasosTitulo: string;
  pasos: ReadonlyArray<{ titulo: string; texto: string }>;
  faq: (lugar: string, tours: TourLanding[]) => PreguntaFrecuente[];
};

function decimal(n: number, locale: string): string {
  return n.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function plazosCancelacion(tours: TourLanding[]): number[] {
  return Array.from(
    new Set(tours.filter((t) => t.cancelacionGratuita && t.horasCancelacion).map((t) => t.horasCancelacion as number))
  ).sort((a, b) => a - b);
}

const TEXTOS: Record<IdiomaLanding, Textos> = {
  en: {
    locale: "en-GB",
    titulo: (lugar) => `Private tours in ${lugar}`,
    intro:
      "Your own guide, just your group. Each card shows whether the price is the total for your group or per person, and you can book online in a couple of minutes.",
    ventajas: [
      "Just your group, no strangers",
      "Clear price before you pay",
      "Secure card payment through Bókun",
      "Questions? Real people on WhatsApp",
    ],
    verTours: "See the tours",
    preguntarWhatsApp: "Ask us on WhatsApp",
    seccion: {
      ciudad: (lugar) => `Private tours in ${lugar}`,
      excursiones: (lugar) => `Private day trips from ${lugar}`,
      isla: (lugar) => `Private tours around ${lugar}`,
    },
    paraDos: "for 2",
    paraCuatro: "for 4",
    totalGrupo: "Total for the group, not per person",
    desde: "From",
    porGrupo: "per group",
    porPersona: "per person",
    recogida: "Pickup available",
    cancelacion: (h) => (h ? `Free cancellation up to ${h} h before` : "Free cancellation"),
    guia: (idiomas) => `Guide in ${idiomas}`,
    nombresIdioma: { en: "English", es: "Spanish", fr: "French", it: "Italian", de: "German", pt: "Portuguese" },
    opinion: (o, locale) =>
      o.ambito === "tour"
        ? `${decimal(o.nota, locale)} on Tripadvisor (${o.total.toLocaleString(locale)} reviews)`
        : `Operator rated ${decimal(o.nota, locale)} on Tripadvisor (${o.total.toLocaleString(locale)} reviews)`,
    verFechas: "See dates and book",
    ayudaTitulo: "Not sure which tour fits?",
    ayudaTexto:
      "Tell us your dates, how many you are and what you'd like to see. We'll reply on WhatsApp with the tour that fits best and its total price for your group.",
    ayudaBoton: "Message us on WhatsApp",
    mensajeWhatsApp: (lugar) =>
      `Hi, we're planning a private tour in ${lugar}.\nDates:\nNumber of people:\nWhat we'd like to see:`,
    pasosTitulo: "How booking works",
    pasos: [
      { titulo: "Choose your tour", texto: "Each tour page shows what's included, where it starts or picks you up, and the guide's languages." },
      { titulo: "Pick a date and your group size", texto: "The calendar shows the total price for your group before you pay anything." },
      { titulo: "Pay securely", texto: "Card payment through Bókun's secure gateway. Your confirmation arrives by email, and we're on WhatsApp if anything is unclear." },
    ],
    faq: (lugar, tours) => {
      const total = tours.length;
      const porPersona = tours.filter((t) => !t.precioPorGrupo).length;
      const conCancelacion = tours.filter((t) => t.cancelacionGratuita).length;
      const plazos = plazosCancelacion(tours);
      const conIngles = tours.filter((t) => t.idiomas.includes("en")).length;
      const conRecogida = tours.filter((t) => t.recogida).length;
      const plazo =
        plazos.length === 1
          ? `up to ${plazos[0]} hours before`
          : plazos.length > 1
            ? `up to ${plazos[0]}-${plazos[plazos.length - 1]} hours before, depending on the tour`
            : "within the period each tour states";
      return [
        {
          pregunta: "Is the price per person or per group?",
          respuesta: `All ${total} tours on this page are private: only your group takes part. Where we show a price for 2 and for 4, it's the total for the whole group, not per person.${porPersona > 0 ? ` ${porPersona === 1 ? "One is" : `${porPersona} are`} priced per person, and the card says so.` : ""} The calendar on each tour page shows the exact total for your group size before you pay.`,
        },
        {
          pregunta: "What's included?",
          respuesta: `It depends on the tour: entry tickets, transport and meals are listed on each tour page. ${conRecogida} of the ${total} tours in ${lugar} offer pickup from your accommodation; the tour page says where and whether it costs extra.`,
        },
        {
          pregunta: "Can I cancel?",
          respuesta:
            conCancelacion > 0
              ? `${conCancelacion} of the ${total} tours have free cancellation ${plazo}. The exact terms of each one are on its page, next to the calendar.`
              : "Each tour states its cancellation terms on its page, next to the calendar.",
        },
        {
          pregunta: "Which languages do the guides speak?",
          respuesta: `${conIngles === total ? `All ${total}` : `${conIngles} of the ${total}`} tours run with an English-speaking guide. The languages of each tour are on its card and its page.`,
        },
        {
          pregunta: "Can the tour be adapted to us?",
          respuesta:
            "Send us your dates, group size and interests on WhatsApp. We'll tell you which tour fits best and ask the guide whether it can be adapted (pace, stops, accessibility).",
        },
      ];
    },
  },
  es: {
    locale: "es-ES",
    titulo: (lugar) => `Tours privados en ${lugar}`,
    intro:
      "Tu propio guía y solo vuestro grupo. Cada tarjeta dice si el precio es el total para el grupo o por persona, y se reserva por internet en un par de minutos.",
    ventajas: [
      "Solo vuestro grupo, sin desconocidos",
      "Precio claro antes de pagar",
      "Pago con tarjeta en la pasarela segura de Bókun",
      "¿Dudas? Te atendemos por WhatsApp",
    ],
    verTours: "Ver los tours",
    preguntarWhatsApp: "Pregúntanos por WhatsApp",
    seccion: {
      ciudad: (lugar) => `Tours privados por ${lugar}`,
      excursiones: (lugar) => `Excursiones privadas desde ${lugar}`,
      isla: (lugar) => `Excursiones privadas por ${lugar}`,
    },
    paraDos: "para 2",
    paraCuatro: "para 4",
    totalGrupo: "Total para el grupo, no por persona",
    desde: "Desde",
    porGrupo: "por grupo",
    porPersona: "por persona",
    recogida: "Con recogida",
    cancelacion: (h) => (h ? `Cancelación gratis hasta ${h} h antes` : "Cancelación gratis"),
    guia: (idiomas) => `Guía en ${idiomas}`,
    nombresIdioma: { en: "inglés", es: "español", fr: "francés", it: "italiano", de: "alemán", pt: "portugués" },
    opinion: (o, locale) =>
      o.ambito === "tour"
        ? `${decimal(o.nota, locale)} en Tripadvisor (${o.total.toLocaleString(locale)} opiniones)`
        : `Operador con ${decimal(o.nota, locale)} en Tripadvisor (${o.total.toLocaleString(locale)} opiniones)`,
    verFechas: "Ver fechas y reservar",
    ayudaTitulo: "¿No sabes cuál elegir?",
    ayudaTexto:
      "Dinos las fechas, cuántos sois y qué os gustaría ver. Te contestamos por WhatsApp con el tour que mejor encaja y su precio total para vuestro grupo.",
    ayudaBoton: "Escríbenos por WhatsApp",
    mensajeWhatsApp: (lugar) =>
      `Hola, estamos pensando en un tour privado en ${lugar}.\nFechas:\nNúmero de personas:\nQué nos gustaría ver:`,
    pasosTitulo: "Cómo se reserva",
    pasos: [
      { titulo: "Elige el tour", texto: "En la página de cada tour tienes qué incluye, dónde empieza o dónde te recogen y los idiomas del guía." },
      { titulo: "Elige fecha y cuántos sois", texto: "El calendario te enseña el precio total para vuestro grupo antes de pagar nada." },
      { titulo: "Paga de forma segura", texto: "Pago con tarjeta en la pasarela segura de Bókun. La confirmación llega por email y, si algo no está claro, te atendemos por WhatsApp." },
    ],
    faq: (lugar, tours) => {
      const total = tours.length;
      const porPersona = tours.filter((t) => !t.precioPorGrupo).length;
      const conCancelacion = tours.filter((t) => t.cancelacionGratuita).length;
      const plazos = plazosCancelacion(tours);
      const conEspanol = tours.filter((t) => t.idiomas.includes("es")).length;
      const conRecogida = tours.filter((t) => t.recogida).length;
      const plazo =
        plazos.length === 1
          ? `hasta ${plazos[0]} horas antes`
          : plazos.length > 1
            ? `hasta ${plazos[0]}-${plazos[plazos.length - 1]} horas antes, según el tour`
            : "con el plazo que indica cada uno";
      return [
        {
          pregunta: "¿El precio es por persona o por grupo?",
          respuesta: `Los ${total} tours de esta página son privados: solo va vuestro grupo. Cuando ponemos el precio para 2 y para 4, es el total para todo el grupo, no por persona.${porPersona > 0 ? ` ${porPersona === 1 ? "Uno va" : `${porPersona} van`} por persona y la tarjeta lo dice.` : ""} El calendario de cada tour te enseña el total exacto según cuántos seáis antes de pagar.`,
        },
        {
          pregunta: "¿Qué incluye?",
          respuesta: `Depende del tour: las entradas, el transporte y las comidas vienen en la página de cada uno. ${conRecogida} de los ${total} tours de ${lugar} tienen recogida en el alojamiento; en su página pone dónde y si cuesta aparte.`,
        },
        {
          pregunta: "¿Puedo cancelar?",
          respuesta:
            conCancelacion > 0
              ? `${conCancelacion} de los ${total} tienen cancelación gratis ${plazo}. Las condiciones exactas de cada uno están en su página, junto al calendario.`
              : "Cada tour indica sus condiciones de cancelación en su página, junto al calendario.",
        },
        {
          pregunta: "¿En qué idioma es el guía?",
          respuesta: `${conEspanol === total ? `Los ${total}` : `${conEspanol} de los ${total}`} tours se hacen con guía en español. Los idiomas de cada uno están en su tarjeta y en su página.`,
        },
        {
          pregunta: "¿Se puede adaptar el tour a nosotros?",
          respuesta:
            "Escríbenos por WhatsApp con las fechas, cuántos sois y qué os interesa. Te decimos qué tour encaja mejor y le preguntamos al guía si se puede adaptar (ritmo, paradas, accesibilidad).",
        },
      ];
    },
  },
};

function TarjetaTour({ tour, t }: { tour: TourLanding; t: Textos }) {
  const formato = new Intl.NumberFormat(t.locale, {
    style: "currency",
    currency: tour.moneda,
    maximumFractionDigits: 0,
  });
  const idiomas = tour.idiomas.map((c) => t.nombresIdioma[c]).filter(Boolean).join(", ");
  const conTotales = tour.totalDos !== null;

  return (
    <Link
      href={tour.url}
      prefetch={false}
      className="group flex flex-col overflow-hidden rounded-xl border border-piedra-200 bg-white transition hover:border-anil-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-anil-500 focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-piedra-100">
        {tour.imagen ? (
          <Image
            src={tour.imagen}
            alt={tour.imagenAlt}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : null}
        {tour.recogida ? (
          <span className="absolute left-3 top-3 rounded bg-piedra-900 px-2 py-1 text-xs font-semibold text-white">
            {t.recogida}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-fraunces text-xl font-bold leading-tight text-piedra-900 transition-colors group-hover:text-anil-700">
          {tour.titulo}
        </h3>
        {tour.opinion ? (
          <p className="mt-2 text-sm text-piedra-700">
            <span className="text-azafran-600" aria-hidden="true">
              ★
            </span>{" "}
            {t.opinion(tour.opinion, t.locale)}
          </p>
        ) : null}
        <ul className="mt-3 space-y-1 text-sm text-piedra-600">
          {tour.duracion ? <li>{tour.duracion}</li> : null}
          {idiomas ? <li>{t.guia(idiomas)}</li> : null}
          {tour.cancelacionGratuita ? (
            <li className="font-semibold text-cobre-600">✓ {t.cancelacion(tour.horasCancelacion)}</li>
          ) : null}
        </ul>
        <div className="mt-auto border-t border-piedra-100 pt-4">
          {conTotales ? (
            <>
              <p className="text-piedra-900">
                <span className="text-xl font-bold">{formato.format(tour.totalDos as number)}</span>{" "}
                <span className="text-sm text-piedra-600">{t.paraDos}</span>
                {tour.totalCuatro !== null ? (
                  <>
                    <span className="mx-2 text-piedra-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xl font-bold">{formato.format(tour.totalCuatro)}</span>{" "}
                    <span className="text-sm text-piedra-600">{t.paraCuatro}</span>
                  </>
                ) : null}
              </p>
              <p className="mt-1 text-xs text-piedra-500">{t.totalGrupo}</p>
            </>
          ) : (
            <p className="text-piedra-900">
              <span className="text-sm text-piedra-600">{t.desde} </span>
              <span className="text-xl font-bold">{formato.format(tour.precioDesde)}</span>{" "}
              <span className="text-sm text-piedra-600">{tour.precioPorGrupo ? t.porGrupo : t.porPersona}</span>
            </p>
          )}
          <span className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-azafran-500 px-5 py-3 font-semibold text-piedra-900 transition-colors group-hover:bg-azafran-400">
            {t.verFechas}
          </span>
        </div>
      </div>
    </Link>
  );
}

type Props = {
  idioma: IdiomaLanding;
  lugar: string;
  secciones: SeccionLanding[];
};

export default function LandingPrivados({ idioma, lugar, secciones }: Props) {
  const t = TEXTOS[idioma];
  const tours = secciones.flatMap((s) => s.tours);
  const whatsapp = urlWhatsApp(t.mensajeWhatsApp(lugar));

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: tours.map((tour, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}${tour.url}`,
      name: tour.titulo,
    })),
  };

  return (
    <main className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />

      <header className="bg-anil-500 py-12 text-white md:py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h1 className="font-fraunces text-3xl font-bold leading-tight md:text-5xl">{t.titulo(lugar)}</h1>
          <p className="mt-4 max-w-3xl text-lg text-anil-50 md:text-xl">{t.intro}</p>
          <ul className="mt-6 grid gap-x-6 gap-y-2 text-sm text-anil-50 sm:grid-cols-2 lg:flex lg:flex-wrap">
            {t.ventajas.map((v) => (
              <li key={v} className="flex items-center gap-2">
                <span aria-hidden="true" className="text-azafran-300">
                  ✓
                </span>
                {v}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={`#${ANCLA_TOURS}`}
              className="inline-flex items-center justify-center rounded-lg bg-azafran-500 px-6 py-3 font-semibold text-piedra-900 transition-colors hover:bg-azafran-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-azafran-500 focus-visible:ring-offset-2 focus-visible:ring-offset-anil-500"
            >
              {t.verTours}
            </a>
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              data-reserva="landing-cabecera"
              className="inline-flex items-center justify-center rounded-lg border border-white/70 px-6 py-3 font-semibold text-white transition-colors hover:bg-white hover:text-anil-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-anil-500"
            >
              {t.preguntarWhatsApp}
            </a>
          </div>
        </div>
      </header>

      <div id={ANCLA_TOURS} className="scroll-mt-20">
        {secciones.map((s, i) => (
          <section key={s.tipo} className={i % 2 === 1 ? "border-y border-piedra-200 bg-piedra-50" : ""}>
            <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
              <h2 className="mb-6 font-fraunces text-2xl font-bold text-piedra-900 md:text-3xl">
                {t.seccion[s.tipo](lugar)}
              </h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {s.tours.map((tour) => (
                  <TarjetaTour key={tour.bokunId} tour={tour} t={t} />
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      <section className="bg-anil-50">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center md:py-16">
          <h2 className="font-fraunces text-2xl font-bold text-piedra-900 md:text-3xl">{t.ayudaTitulo}</h2>
          <p className="mt-4 text-lg text-piedra-700">{t.ayudaTexto}</p>
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            data-reserva="landing-ayuda"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-anil-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-anil-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-anil-500 focus-visible:ring-offset-2"
          >
            {t.ayudaBoton}
          </a>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
          <h2 className="mb-8 font-fraunces text-2xl font-bold text-piedra-900 md:text-3xl">{t.pasosTitulo}</h2>
          <ol className="grid gap-6 md:grid-cols-3">
            {t.pasos.map((p, i) => (
              <li key={p.titulo} className="rounded-xl border border-piedra-200 p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-anil-500 font-bold text-white" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-piedra-900">{p.titulo}</h3>
                <p className="mt-2 text-piedra-600">{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-piedra-200">
        <div className="mx-auto max-w-3xl px-4 py-12 md:py-16">
          <FaqActividad idioma={idioma} preguntas={t.faq(lugar, tours)} />
        </div>
      </section>
    </main>
  );
}
