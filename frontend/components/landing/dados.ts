/** [título, matéria, quando usar, fórmula, por que vale, código no banco] */
export type LemaVitrine = [string, string, string, string, string, string?];

export interface DadosVitrine {
  total: number;
  provas: Record<string, Record<string, number>>;
  lemas: LemaVitrine[];
}

/** O que vai junto com a página: os números e a matéria de cada lema, uma letra por ponto do mapa. */
export interface InicioVitrine {
  total: number;
  provas: DadosVitrine["provas"];
  pontos: string;
}

export const PROVAS = [
  "ENEM",
  "FUVEST",
  "UNICAMP",
  "CEDERJ",
  "ITA",
  "IME",
  "AFA",
  "EFOMM",
  "Escola Naval",
  "EsPCEx",
  "EEAR",
  "EPCAR",
  "Colégio Naval",
  "ESA",
  "Olimpíadas",
];

export const ASSUNTOS = [
  "Matemática Básica",
  "Álgebra",
  "Funções",
  "Polinômios e Complexos",
  "Trigonometria",
  "Geometria Plana",
  "Geometria Espacial",
  "Geometria Analítica",
  "Probabilidade e Combinatória",
  "Teoria dos Números",
  "Álgebra Linear",
  "Cálculo",
];

export const resumir = ({ total, provas, lemas }: DadosVitrine): InicioVitrine => ({
  total,
  provas,
  pontos: lemas.map((l) => (ASSUNTOS.indexOf(l[1]) + 1).toString(36)).join(""),
});

/** Desfaz o resumo. Os lemas vêm na mesma ordem, ainda sem texto, e por isso o céu já é o definitivo. */
export const abrirResumo = ({ total, provas, pontos }: InicioVitrine): DadosVitrine => ({
  total,
  provas,
  lemas: Array.from(pontos, (p) => ["", ASSUNTOS[parseInt(p, 36) - 1] || "", "", "", ""]),
});

/** Questões de cada matéria, somando todas as provas. */
export function porMateria(provas: DadosVitrine["provas"] = {}) {
  const soma: Record<string, number> = {};
  for (const p of Object.values(provas)) for (const [m, n] of Object.entries(p)) soma[m] = (soma[m] || 0) + n;
  return soma;
}

export const numero = (n: number) => n.toLocaleString("pt-BR");
export const questoes = (n: number) => `${numero(n)} ${n === 1 ? "questão" : "questões"}`;

/** Endereço do banco já filtrado. */
export function enderecoBanco(prova?: string, materia?: string) {
  const p = new URLSearchParams();
  if (prova) p.set(prova === "Olimpíadas" ? "categoria_banca" : "banca", prova);
  if (materia) p.set("materia", materia);
  const q = p.toString();
  return q ? `/questoes?${q}` : "/questoes";
}

/** Cinco lemas bem descritos da matéria, espalhados pelo catálogo. */
export function amostraDaMateria(lemas: LemaVitrine[], materia: string, limite = 5): LemaVitrine[] {
  const vezes = new Map<string, number>();
  for (const l of lemas) vezes.set(l[2], (vezes.get(l[2]) || 0) + 1);
  const bons = lemas.filter(
    (l) => l[1] === materia && vezes.get(l[2]) === 1 && l[2].length > 45 && l[2].length < 150 && l[0].length < 62 && !/[\^_=[\]]/.test(l[0] + l[2]),
  );
  if (bons.length <= limite) return bons.length ? bons : lemas.filter((l) => l[1] === materia).slice(0, limite);
  return Array.from({ length: limite }, (_, i) => bons[Math.floor((i * bons.length) / limite)]);
}
