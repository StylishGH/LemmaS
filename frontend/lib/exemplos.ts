/** Exemplos dos lemas, um arquivo por matéria em public/exemplos: código → [enunciado, resolução, resposta]. */
export type Exemplos = Record<string, [enunciado: string, resolucao: string, resposta: string]>;

/** Figuras dos exemplos, em public/figuras: código → [largura, altura, descrição, dado, pergunta, resolução, áreas da resolução], as quatro últimas em SVG. */
export type Figura = [largura: number, altura: number, descricao: string, dado: string, pergunta: string, resolucao: string, fundo: string];

export const nomeDeArquivo = (materia: string) =>
  materia
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "-");

export const arquivoDeExemplos = (materia: string) => `/exemplos/${nomeDeArquivo(materia)}.json`;

export const MATERIAS_COM_FIGURA = ["Geometria Plana", "Geometria Analítica", "Geometria Espacial", "Trigonometria"];
export const arquivoDeFiguras = (materia: string) => (MATERIAS_COM_FIGURA.includes(materia) ? `/figuras/${nomeDeArquivo(materia)}.json` : null);

/** Cola a pontuação na fórmula: o navegador deixa a linha quebrar entre as duas, e a vírgula caía sozinha embaixo. */
export const colarPontuacao = (texto: string) => texto.replace(/\$([^$]+)\$([.,;:?!]+)/g, (_, conta, ponto) => `$${conta}\\text{${ponto}}$`);
