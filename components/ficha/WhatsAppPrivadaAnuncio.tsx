"use client";

import { useEffect, useState } from "react";
import { llegadaDeLaVisita } from "@/lib/referenciaAnuncio";

type Props = {
  href: string;
  texto: string;
  nota: string;
};

/**
 * Botón de WhatsApp bajo el calendario de una ficha privada. Solo se muestra
 * a quien llegó desde un anuncio de Google: las privadas se venden hablando
 * y ese visitante lo hemos pagado. El resto de visitas no lo ve.
 */
export default function WhatsAppPrivadaAnuncio({ href, texto, nota }: Props) {
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    setVisible(llegadaDeLaVisita().deAnuncio);
  }, []);

  if (!visible) return null;

  return (
    <div className="mt-4" data-reserva="whatsapp-privada">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex w-full items-center justify-center rounded-lg bg-piedra-900 hover:bg-piedra-800 px-6 py-3 text-center text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-anil-500 focus-visible:ring-offset-2"
      >
        {texto}
      </a>
      <p className="mt-2 text-xs text-piedra-500">{nota}</p>
    </div>
  );
}
