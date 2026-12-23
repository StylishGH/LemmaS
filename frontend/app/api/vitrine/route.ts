import { NextResponse } from "next/server";
import { noAr, vitrineDoAcervo } from "@/lib/acervo";

/* Os textos dos lemas do mapa da landing. Ficam prontos no build e se refazem a cada hora, para ninguém esperar o banco. */
export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  try {
    return NextResponse.json(await vitrineDoAcervo());
  } catch (err: unknown) {
    if (noAr()) throw err;
    console.error("Exceção no /api/vitrine:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Não deu para ler o acervo agora." }, { status: 503 });
  }
}
