import { corrigirLatex, extrairEnunciadoEAlternativas } from "./math-parser";
import { mathPreviewParts } from "./math-preview";

/** Começo do enunciado, sem alternativas nem imagens, sem cortar fórmula no meio. */
export function resumirEnunciado(enunciado: string | null | undefined, limite = 260): string {
  if (!enunciado) return "";
  const corpo = corrigirLatex(extrairEnunciadoEAlternativas(enunciado).corpo)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    // "\n" escrito como texto no banco, sem tocar em \nu, \neq e outros comandos
    .replace(/\\n(?![a-z])/g, " ")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return mathPreviewParts(corpo, limite)
    .map((p) => (p.type === "text" ? p.content : p.type === "block" ? `$$${p.content}$$` : `$${p.content}$`))
    .join("");
}
