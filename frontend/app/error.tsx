"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Cabecalho } from "@/components/atlas/Cabecalho";

export default function Erro({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="at-moldura">
      <Cabecalho />
      <main className="at-pagina">
        <h1 className="at-titulo">Algo quebrou nesta página</h1>
        <p className="mt-3 mb-7 max-w-[60ch]">A falha foi nossa. Tente abrir de novo. Se continuar, volte ao começo e nos avise pelo botão de feedback.</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" className="at-botao" onClick={retry}>
            Tentar de novo
          </button>
          <Link href="/" prefetch={false} className="at-texto">
            Voltar ao começo
          </Link>
        </div>
      </main>
    </div>
  );
}
