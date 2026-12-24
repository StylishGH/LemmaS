import { corrigirLatex, extrairEnunciadoEAlternativas } from "./math-parser";
import { mathPreviewParts } from "./math-preview";
import { separarTabelas } from "./tabela-markdown";

/** Começo do enunciado, sem alternativas nem imagens, sem cortar fórmula no meio. */
export function resumirEnunciado(enunciado: string | null | undefined, limite = 260): string {
  if (!enunciado) return "";
  const semTabela = separarTabelas(extrairEnunciadoEAlternativas(enunciado).corpo)
    .map((p) => (p.tipo === "texto" ? p.texto : ""))
    .join(" ");
  const corpo = corrigirLatex(semTabela)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    // "\n" escrito como texto no banco, sem tocar em \nu, \neq e outros comandos
    .replace(/\\n(?![a-z])/g, " ")
    .replace(/\*\*/g, "")
    .replace(/(?<![\w*])\*(\p{L}[^*$\n]{0,60})\*(?!\w)/gu, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return mathPreviewParts(corpo, limite)
    .map((p) => (p.type === "text" ? p.content : p.type === "block" ? `$$${p.content}$$` : `$${p.content}$`))
    .join("");
}
