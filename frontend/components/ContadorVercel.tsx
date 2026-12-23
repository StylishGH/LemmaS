"use client";

import { Analytics } from "@vercel/analytics/next";
import { disseSim, useEscolha } from "@/lib/consentimento";

/** O contador da Vercel não usa cookie, mas a promessa é uma só: sem o "sim", nenhuma visita é medida. */
export function ContadorVercel() {
  // Quem volta atrás depois do "sim": o script já está na página, então cada envio pergunta de novo. O texto procurado no banco não vai junto
  return useEscolha() === "sim" ? <Analytics beforeSend={(evento) => (disseSim() ? { ...evento, url: evento.url.split(/[?#]/)[0] } : null)} /> : null;
}
