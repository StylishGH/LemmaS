import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/components/atlas/Cabecalho";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NaoEncontrada() {
  return (
    <div className="at-moldura">
      <Cabecalho />
      <main className="at-pagina">
        <h1 className="at-titulo">Este ponto não está no mapa</h1>
        <p className="mt-3 mb-7 max-w-[60ch]">A página que você procura mudou de lugar ou nunca existiu. As questões continuam aqui.</p>
        <Link href="/questoes" className="at-botao">
          Ir para as questões
        </Link>
      </main>
    </div>
  );
}
