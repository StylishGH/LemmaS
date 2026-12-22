/** [título, matéria, quando usar, fórmula, por que vale] */
export type LemaVitrine = [string, string, string, string, string];

export interface DadosVitrine {
  total: number;
  provas: Record<string, Record<string, number>>;
  lemas: LemaVitrine[];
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

const semAcento = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Lemas que têm todas as palavras digitadas, com o título na frente. */
export function procurarLemas(lemas: LemaVitrine[], texto: string, limite = 5): LemaVitrine[] {
  const busca = semAcento(texto.trim());
  if (!busca) return [];
  const palavras = busca.split(/\s+/);
  const nota = (l: LemaVitrine) => (semAcento(l[0]).includes(busca) ? 0 : 1000) + (l[2] ? 0 : 500) + l[0].length;
  return lemas
    .filter((l) => {
      const tudo = semAcento(`${l[0]} ${l[2]} ${l[1]}`);
      return palavras.every((p) => tudo.includes(p));
    })
    .sort((a, b) => nota(a) - nota(b))
    .slice(0, limite);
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
