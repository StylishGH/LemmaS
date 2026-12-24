/** Exemplos dos lemas, um arquivo por matéria em public/exemplos: código → [enunciado, resolução, resposta]. */
export type Exemplos = Record<string, [enunciado: string, resolucao: string, resposta: string]>;

export const arquivoDeExemplos = (materia: string) =>
  `/exemplos/${materia
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")}.json`;

/** Cola a pontuação na fórmula: o navegador deixa a linha quebrar entre as duas, e a vírgula caía sozinha embaixo. */
export const colarPontuacao = (texto: string) => texto.replace(/\$([^$]+)\$([.,;:?!]+)/g, (_, conta, ponto) => `$${conta}\\text{${ponto}}$`);
