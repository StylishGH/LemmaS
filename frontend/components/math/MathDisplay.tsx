"use client";

import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { resolveFigureUrl, getFallbackFigureUrl } from "@/lib/image-url";
import { KATEX_MACROS, cleanLatexForKatex, renderMathText } from "@/lib/math-sanitize";
import { quebrarNoSinal } from "@/lib/partes-formula";
import { separarTabelas, type TabelaLida } from "@/lib/tabela-markdown";
export { KATEX_MACROS, cleanLatexForKatex, sanitizeMathText, renderMathText, TOKEN_REAL } from "@/lib/math-sanitize";

interface MathDisplayProps {
  children: string;
  displayMode?: boolean;
  className?: string;
  errorColor?: string;
}

export function MathDisplay({ 
  children, 
  displayMode = false, 
  className = "",
  errorColor = "text-traco-texto"
}: MathDisplayProps) {
  const rendered = useMemo<{ html: string; error: string | null }>(() => {
    const limpo = cleanLatexForKatex(children);
    const sanitizedInput = displayMode ? limpo : quebrarNoSinal(limpo);
    if (!sanitizedInput) return { html: "", error: null };

    try {
      let html = katex.renderToString(sanitizedInput, {
        displayMode,
        throwOnError: false,
        strict: "warn",
        trust: false,
        macros: KATEX_MACROS,
      });

      // Se o KaTeX gerou span de erro interno (.katex-error), tenta uma limpeza agressiva de fallback
      if (html.includes("katex-error")) {
        // Tenta remover comandos desconhecidos ou balancear chaves
        const fallback = sanitizedInput
          .replace(/\\[a-zA-Z]+\b(?![{a-zA-Z])/g, "")
          .replace(/[{}]/g, "")
          .trim();
        if (fallback) {
          try {
            html = katex.renderToString(fallback, { displayMode, throwOnError: false });
          } catch {
            // Mantém renderização do KaTeX
          }
        }
      }

      return { html, error: null };
    } catch (err) {
      return { html: "", error: err instanceof Error ? err.message : "Erro ao renderizar LaTeX" };
    }
  }, [children, displayMode]);

  if (rendered.error) {
    return (
      <span className={`${className} ${errorColor} text-sm`} title={rendered.error}>
        [LaTeX: {children}]
      </span>
    );
  }

  return <span className={className} dangerouslySetInnerHTML={{ __html: rendered.html }} />;
}

interface MathInlineProps {
  latex: string;
  className?: string;
}

export function MathInline({ latex, className = "" }: MathInlineProps) {
  return <MathDisplay displayMode={false} className={className}>{latex}</MathDisplay>;
}

interface MathBlockProps {
  latex: string;
  className?: string;
}

export function MathBlock({ latex, className = "" }: MathBlockProps) {
  return <MathDisplay displayMode={true} className={className}>{latex}</MathDisplay>;
}

function FormattedInlineLine({ content }: { content: string }) {
  if (!content) return null;

  // Headings markdown: ### H3, ## H2, # H1
  const h3Match = content.match(/^###\s+(.+)$/);
  if (h3Match) {
    return (
      <span className="block font-semibold mt-4 mb-1">
        {h3Match[1]}
      </span>
    );
  }

  const h2Match = content.match(/^##\s+(.+)$/);
  if (h2Match) {
    return (
      <span className="block font-semibold mt-4 mb-1.5">
        {h2Match[1]}
      </span>
    );
  }

  const h1Match = content.match(/^#\s+(.+)$/);
  if (h1Match) {
    return (
      <span className="block font-semibold mt-5 mb-2">
        {h1Match[1]}
      </span>
    );
  }

  // Divide por blocos de código inline `...`
  const codeParts = content.split(/(`[^`]+?`)/g);
  return (
    <span>
      {codeParts.map((part, i) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
          return (
            <code
              key={`c-${i}`}
              className="mx-0.5 bg-leve px-1.5 py-0.5 font-mono text-[0.9em]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        // Divide por negrito **...**
        const boldParts = part.split(/(\*\*[\s\S]*?\*\*)/g);
        return (
          <span key={`cp-${i}`}>
            {boldParts.map((sub, j) => {
              if (sub.startsWith("**") && sub.endsWith("**") && sub.length >= 4) {
                return (
                  <strong key={`b-${j}`} className="font-semibold">
                    {sub.slice(2, -2)}
                  </strong>
                );
              }
              // Divide por itálico *...* (asterisco simples)
              const italicParts = sub.split(/(\*[^\*]+?\*)/g);
              return (
                <span key={`nb-${j}`}>
                  {italicParts.map((it, k) => {
                    if (it.startsWith("*") && it.endsWith("*") && it.length >= 2 && !it.startsWith("**")) {
                      return (
                        <em key={`i-${k}`} className="italic">
                          {it.slice(1, -1)}
                        </em>
                      );
                    }
                    return it;
                  })}
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

function FormattedTextChunk({ content }: { content: string }) {
  if (!content) return null;

  // 1. Extrai blocos de imagem markdown ![alt](url)
  const imageParts = content.split(/(!\[[^\]]*\]\([^)]+\))/g);

  return (
    <>
      {imageParts.map((imgPart, imgIdx) => {
        const imgMatch = imgPart.match(/^!\[(.*?)\]\((.*?)\)$/);
        if (imgMatch) {
          const alt = imgMatch[1];
          const rawUrl = imgMatch[2]?.trim();
          if (!rawUrl || rawUrl === "null" || rawUrl === "undefined" || rawUrl.includes("[asy]") || rawUrl.startsWith("asy:")) {
            return null;
          }
          return (
            <span key={`img-${imgIdx}`} className="my-3 block text-center clear-both">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveFigureUrl(rawUrl)}
                alt={alt || "Figura matemática da questão"}
                className="question-diagram-invertible mx-auto max-h-80 max-w-full object-contain"
                loading="lazy"
                onError={(e) => {
                  const target = e.currentTarget;
                  const fallbackUrl = getFallbackFigureUrl(rawUrl);
                  if (!target.dataset.fallback && fallbackUrl && fallbackUrl !== target.src) {
                    target.dataset.fallback = "1";
                    target.src = fallbackUrl;
                  } else {
                    target.style.display = "none";
                    if (target.parentElement) {
                      target.parentElement.style.display = "none";
                    }
                  }
                }}
              />
              {alt && !alt.toLowerCase().startsWith("figura") && (
                <span className="mt-1 block text-sm text-apoio">
                  {alt}
                </span>
              )}
            </span>
          );
        }

        // Divide por linhas para processar cabeçalhos markdown sem colidir com LaTeX
        const lines = imgPart.split("\n");
        return (
          <span key={`txt-${imgIdx}`}>
            {lines.map((l, lIdx) => (
              <span key={`line-${lIdx}`}>
                {lIdx > 0 && !/^#{1,3}\s/.test(lines[lIdx - 1]) && "\n"}
                <FormattedInlineLine content={l} />
              </span>
            ))}
          </span>
        );
      })}
    </>
  );
}

/**
 * Componente para renderizar texto com LaTeX misto e markdown simples
 */
interface MathTextProps {
  text: string;
  className?: string;
}

/** Papéis em vez de <table>: o enunciado também aparece dentro de parágrafos, onde <table> não pode entrar. */
function Tabela({ cabecalho, linhas }: TabelaLida) {
  return (
    <span className="at-tabela">
      <span role="table">
        {cabecalho && (
          <span role="row">
            {cabecalho.map((c, i) => (
              <span key={i} role="columnheader">
                {c && <MathText text={c} />}
              </span>
            ))}
          </span>
        )}
        {linhas.map((linha, i) => (
          <span key={i} role="row">
            {linha.map((c, j) => (
              <span key={j} role="cell">
                {c && <MathText text={c} />}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}

export function MathText({ text, className = "" }: MathTextProps) {
  const pedacos = separarTabelas(text);
  if (pedacos.some((p) => p.tipo === "tabela")) {
    return (
      <span className={`block max-w-full ${className}`}>
        {pedacos.map((p, i) => (p.tipo === "tabela" ? <Tabela key={i} {...p.tabela} /> : <MathText key={i} text={p.texto} />))}
      </span>
    );
  }
  const parts = renderMathText(text);

  return (
    <span className={`inline-block max-w-full whitespace-pre-line leading-relaxed ${className}`}>
      {parts.map((part, i) => {
        switch (part.type) {
          case "block":
            return <MathBlock key={`block-${i}`} latex={part.content.trim()} className="block my-2" />;
          case "inline":
            return <MathInline key={`inline-${i}`} latex={part.content.trim()} className="px-0.5" />;
          case "text":
            // A fórmula em bloco já quebra a linha: o "\n" que vem depois dela abria um buraco
            return <FormattedTextChunk key={`text-${i}`} content={parts[i - 1]?.type === "block" ? part.content.replace(/^[ \t]*\n/, "") : part.content} />;
        }
      })}
    </span>
  );
}