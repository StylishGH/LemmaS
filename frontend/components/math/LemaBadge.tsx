"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Janela } from "@/components/atlas/Janela";
import { ProsaLema } from "@/components/atlas/ProsaLema";
import { fracoes } from "@/lib/fracoes";
import { MathText } from "@/components/math/MathDisplay";

export interface LemmaData {
  id: number;
  codigo: string;
  titulo: string;
  materia: string;
  topico: string;
  nivel: string;
  formula_latex: string;
  gatilho_reconhecimento: string;
  intuicao_prova?: string;
  questoes_vinculadas_count: number;
}

// Cache global no cliente para evitar requisições repetidas na mesma sessão
const globalLemmaCache = new Map<string, LemmaData>();
const pendingFetches = new Map<string, Promise<LemmaData | null>>();

async function fetchLemma(identifier: string): Promise<LemmaData | null> {
  const clean = identifier.trim().toUpperCase();
  if (globalLemmaCache.has(clean)) {
    return globalLemmaCache.get(clean) || null;
  }

  if (pendingFetches.has(clean)) {
    return pendingFetches.get(clean)!;
  }

  const promise = (async () => {
    try {
      const isNum = /^\d+$/.test(clean);
      const url = isNum ? `/api/lemmas?id=${clean}` : `/api/lemmas?codigo=${encodeURIComponent(clean)}`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const json = await res.json();
      if (json && json.lema) {
        const lema: LemmaData = json.lema;
        globalLemmaCache.set(lema.codigo.toUpperCase(), lema);
        globalLemmaCache.set(String(lema.id), lema);
        const numOnly = lema.codigo.replace(/\D/g, "");
        if (numOnly) {
          globalLemmaCache.set(`LEMA-${numOnly}`, lema);
          globalLemmaCache.set(numOnly, lema);
          globalLemmaCache.set(String(parseInt(numOnly, 10)), lema);
        }
        return lema;
      }
    } catch (err) {
      console.warn("Erro ao buscar dados do lema:", err);
    } finally {
      pendingFetches.delete(clean);
    }
    return null;
  })();

  pendingFetches.set(clean, promise);
  return promise;
}

function sanitizeLemmaLatex(raw: string): string {
  if (!raw) return "";
  let clean = raw.trim();
  // Converte \vec com múltiplos caracteres (ex: \vec{AB}, \vec {AB}) para \overrightarrow{AB}
  clean = clean.replace(/\\vec\s*\{([A-Za-z0-9]{2,})\}/g, "\\overrightarrow{$1}");
  clean = clean.replace(/\\vec\s+([A-Za-z]{2,})/g, "\\overrightarrow{$1}");
  clean = clean.replace(/\\vec\s*\{([A-Za-z0-9])\}/g, "\\vec{$1}");
  // Corrige subscritos desbalanceados ou com espaços soltos como $_ { \triangle ABC }
  clean = clean.replace(/\$\s*_\s*\{/g, "_{");
  clean = clean.replace(/(?:^|[\s=+\-*/])_\s*\{/g, " {}_{");
  // Corrige barras verticais duplas espaçadas | | para \|
  clean = clean.replace(/\|\s*\|/g, "\\|");
  // Divisão com barra vira fração em pé
  return clean.replace(/^\$\$([\s\S]+)\$\$$/, (_, conta: string) => `$$${fracoes(conta)}$$`);
}

interface LemaBadgeProps {
  lemaCodigo?: string | null;
  lemaId?: number | null;
  initialData?: LemmaData | null;
  /** compact: só o número. default: com o nome do lema. */
  variant?: "default" | "compact";
}

/** O lema da questão. Abre a ideia, quando usar e as outras questões que passam por ele. */
export default function LemaBadge({ lemaCodigo, lemaId, initialData, variant = "default" }: LemaBadgeProps) {
  const [data, setData] = useState<LemmaData | null>(initialData || null);
  const [isOpen, setIsOpen] = useState(false);

  const identifier = lemaCodigo || (lemaId ? String(lemaId) : null);

  useEffect(() => {
    if (initialData) {
      setData(initialData);
      return;
    }
    if (!identifier) return;

    const cached = globalLemmaCache.get(identifier.trim().toUpperCase());
    if (cached) {
      setData(cached);
      return;
    }

    let isMounted = true;
    fetchLemma(identifier).then((res) => {
      if (isMounted && res) {
        setData(res);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [identifier, initialData]);

  if (!identifier && !data) {
    return null;
  }

  const displayCode = data?.codigo || (lemaCodigo ? lemaCodigo.toUpperCase() : `LEMA-${String(lemaId).padStart(4, "0")}`);
  const numero = parseInt(displayCode.replace(/\D/g, ""), 10);
  // Parte do banco ainda tem nome provisório, tipo “Invariante #055”: nesses, o número basta.
  const nome = data?.titulo && !/#\s*\d+/.test(data.titulo) ? data.titulo : null;
  const rotulo = Number.isNaN(numero) ? displayCode : `Lema ${numero}`;

  return (
    <>
      <button type="button" className="at-texto text-left" onClick={() => setIsOpen(true)}>
        {variant === "default" && nome ? (
          <>
            Lema: <ProsaLema texto={nome} />
          </>
        ) : (
          rotulo
        )}
      </button>

      {isOpen && (
        <Janela titulo={nome ?? rotulo} aoFechar={() => setIsOpen(false)}>
          <p className="at-apoio mt-1">
            {displayCode}
            {data?.materia && `, ${data.materia}`}
          </p>
          {data?.formula_latex && (
            <div className="my-5 overflow-x-auto border-y border-linha py-5 text-lg">
              <MathText text={sanitizeLemmaLatex(data.formula_latex)} />
            </div>
          )}
          {data?.gatilho_reconhecimento && (
            <>
              <h3 className="mt-4">Quando usar</h3>
              <p>
                <ProsaLema texto={data.gatilho_reconhecimento} />
              </p>
            </>
          )}
          {data?.intuicao_prova && (
            <>
              <h3 className="mt-4">Por que vale</h3>
              <p>
                <ProsaLema texto={data.intuicao_prova} />
              </p>
            </>
          )}
          {!data && <p className="mt-4">Os detalhes deste lema não carregaram.</p>}
          <Link href={`/questoes?lema=${displayCode}`} className="at-botao mt-6" onClick={() => setIsOpen(false)}>
            {(data?.questoes_vinculadas_count ?? 0) > 1 ? `Ver as ${data!.questoes_vinculadas_count} questões com ele` : "Ver no banco de questões"}
          </Link>
        </Janela>
      )}
    </>
  );
}
