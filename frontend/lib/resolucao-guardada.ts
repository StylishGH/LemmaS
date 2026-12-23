/* A maior parte das resoluções do banco veio de olimpíadas de fora e está em outra língua. */

const PORTUGUES = /\b(?:não|então|são|também|é|está|até|assim|logo|temos|seja|sejam|pois|portanto|onde|número|números|questão|equação|soma|ângulo|ângulos|triângulo|resposta|dessa|desse|pela|pelo)\b|(?:ção|ções|ões)\b/giu;
const OUTRA = /\b(?:the|that|then|and|we|hence|since|let|which|und|der|dass|wir|ist|que l|les|des|est|donc|soit|entonces|hagamos|los|las|una|sea|tenemos|luego)\b|[\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/giu;

/** Dá para ler direto: em português, com texto de verdade e sem figura que ficou para trás. */
export function resolucaoEmPortugues(solucao: string | null | undefined): boolean {
  if (!solucao || solucao.trim().length < 120 || /attached_image/.test(solucao)) return false;
  const texto = solucao.replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$/g, " ");
  const nossas = texto.match(PORTUGUES)?.length ?? 0;
  return nossas >= 3 && nossas > 3 * (texto.match(OUTRA)?.length ?? 0);
}

/** Tira a referência a figura que não veio junto e o rótulo "Solution:" do começo. */
export const limparResolucao = (solucao: string) => solucao.replace(/!\[[^\]]*\]\(attached_image[^)]*\)/g, " ").replace(/^\s*Solution:?\s*/i, "").trim();
