/**
 * A construção do quadro de geometria: uma lista de passos, cada um apontando para os de que depende.
 * As contas ficam em geometria-calculo.ts e o que cada toque faz, em geometria-toque.ts.
 */

/** O mesmo código das figuras dos lemas: o que foi dado, o que se pede e o que se descobriu. */
export type Papel = "dado" | "pedido" | "achado";

export type Tipo =
  | "ponto"
  | "pontoEm"
  | "encontro"
  | "medio"
  | "girado"
  | "segmento"
  | "reta"
  | "semirreta"
  | "poligono"
  | "circulo"
  | "circuloRaio"
  | "compasso"
  | "circulo3"
  | "perpendicular"
  | "paralela"
  | "mediatriz"
  | "bissetriz"
  | "tangente"
  | "tangenteEm"
  | "distancia"
  | "angulo"
  | "area";

export interface Passo {
  id: string;
  tipo: Tipo;
  /** Só pontos, retas construídas e círculos têm nome próprio; os outros usam o nome dos pontos. */
  nome?: string;
  de: string[];
  x?: number;
  y?: number;
  /** Onde o ponto preso está: fração do segmento ou ângulo no círculo. Assim ele acompanha quem o segura. */
  t?: number;
  /** Qual dos dois: encontro com círculo ou tangente. */
  n?: 0 | 1;
  /** O raio dado ou o ângulo dado, em graus. */
  valor?: number;
  papel?: Papel;
}

export type Construcao = Passo[];

/** O que o desenho mediu: coordenadas de um ponto, ou comprimento, raio, graus e área. */
export type Medidas = Record<string, { x: number; y: number } | { valor: number } | { some: true }>;

const PONTOS = new Set<Tipo>(["ponto", "pontoEm", "encontro", "medio", "girado"]);
const RETAS = new Set<Tipo>(["segmento", "reta", "semirreta", "perpendicular", "paralela", "mediatriz", "bissetriz", "tangente", "tangenteEm"]);
const CIRCULOS = new Set<Tipo>(["circulo", "circuloRaio", "compasso", "circulo3"]);
const DE_BASE = new Set<Tipo>(["ponto", "pontoEm", "segmento", "reta", "semirreta", "poligono", "circulo", "circuloRaio"]);
const SEM_ORDEM = new Set<Tipo>(["segmento", "reta", "mediatriz", "medio", "distancia", "circulo3"]);

export const ehPonto = (p?: Passo) => !!p && PONTOS.has(p.tipo);
export const ehReta = (p?: Passo) => !!p && RETAS.has(p.tipo);
export const ehCirculo = (p?: Passo) => !!p && CIRCULOS.has(p.tipo);
export const ehMedida = (p?: Passo) => !!p && (p.tipo === "distancia" || p.tipo === "angulo" || p.tipo === "area");
export const temNome = (p: Passo) => p.nome !== undefined;
/** O que a pessoa pôs é dado; o que saiu de uma construção é descoberta, até ela dizer outra coisa. */
export const papelDe = (p: Passo): Papel => p.papel ?? (DE_BASE.has(p.tipo) ? "dado" : "achado");

const LETRAS = [..."ABCDEFGHIJKLMNPQRSTUVWXYZ"];
const RETAS_NOMES = [..."rstuvwmn"];

function nomeLivre(c: Construcao, tipo: Tipo) {
  const usados = new Set(c.map((p) => p.nome));
  if (CIRCULOS.has(tipo)) {
    for (let i = 1; ; i++) if (!usados.has(`c${i}`)) return `c${i}`;
  }
  const base = PONTOS.has(tipo) ? LETRAS : RETAS_NOMES;
  for (let volta = 0; ; volta++) for (const l of base) if (!usados.has(volta ? l + volta : l)) return volta ? l + volta : l;
}

const pega = (c: Construcao, id: string) => c.find((p) => p.id === id);

/** Nome que a pessoa lê: A, AB, ABC, r, c1. */
export function nomeDe(c: Construcao, id: string): string {
  const p = pega(c, id);
  if (!p) return "?";
  return p.nome ?? p.de.map((d) => nomeDe(c, d)).join("");
}

const mesmaLista = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Já existe um igual? Segmento AB e BA são o mesmo. */
export function repetido(c: Construcao, novo: Omit<Passo, "id" | "nome">) {
  if (novo.tipo === "ponto" || novo.tipo === "pontoEm") return undefined;
  const chave = (de: string[]) => (SEM_ORDEM.has(novo.tipo) || (novo.tipo === "encontro" && novo.n === undefined) ? [...de].sort() : de);
  return c.find((p) => p.tipo === novo.tipo && p.n === novo.n && p.valor === novo.valor && mesmaLista(chave(p.de), chave(novo.de)));
}

let conta = 0;
const novoId = (c: Construcao) => {
  let id;
  do id = `p${++conta}`;
  while (pega(c, id));
  return id;
};

/** Põe um passo no fim. Se já existir um igual, devolve o que existe. */
export function acrescenta(c: Construcao, novo: Omit<Passo, "id" | "nome"> & { nome?: string }): { construcao: Construcao; id: string } {
  const igual = repetido(c, novo);
  if (igual) return { construcao: c, id: igual.id };
  const batizado = PONTOS.has(novo.tipo) || CIRCULOS.has(novo.tipo) || ["perpendicular", "paralela", "mediatriz", "bissetriz", "tangente", "tangenteEm"].includes(novo.tipo);
  const passo: Passo = { ...novo, id: novoId(c), ...(batizado ? { nome: novo.nome ?? nomeLivre(c, novo.tipo) } : {}) };
  return { construcao: [...c, passo], id: passo.id };
}

/** Polígono já vem com os lados, para dar para usar cada um. */
export function acrescentaPoligono(c: Construcao, pontos: string[]) {
  let atual = c;
  pontos.forEach((p, i) => {
    atual = acrescenta(atual, { tipo: "segmento", de: [p, pontos[(i + 1) % pontos.length]] }).construcao;
  });
  return acrescenta(atual, { tipo: "poligono", de: pontos });
}

/** Tira o passo e tudo que depende dele. */
export function remove(c: Construcao, id: string): Construcao {
  const fora = new Set([id]);
  for (const p of c) if (p.de.some((d) => fora.has(d))) fora.add(p.id);
  return c.filter((p) => !fora.has(p.id));
}

/** Devolve a mensagem de erro, ou null se o nome serve. */
export function nomeRuim(c: Construcao, id: string, nome: string) {
  if (!/^[\p{L}][\p{L}\d']{0,3}$/u.test(nome)) return "Use uma letra e, se quiser, um número.";
  return c.some((p) => p.id !== id && p.nome === nome) ? `Já existe ${nome} no quadro.` : null;
}

export const muda = (c: Construcao, id: string, parte: Partial<Passo>) => c.map((p) => (p.id === id ? { ...p, ...parte } : p));

/** 4.8 vira 4,8; 7.0710678 vira 7,07. */
export function numero(v: number) {
  const r = Math.round(v * 100) / 100;
  return (Object.is(r, -0) ? 0 : r).toLocaleString("pt-BR", { maximumFractionDigits: 2, useGrouping: false });
}

/** Aceita vírgula ou ponto. */
export function leNumero(t: string) {
  const limpo = t.trim().replace(",", ".");
  const v = /^-?(\d+\.?\d*|\.\d+)$/.test(limpo) ? Number(limpo) : NaN;
  return Number.isFinite(v) && Math.abs(v) <= 10000 ? v : null;
}

const PAPEL_TEXTO: Record<Papel, string> = { dado: "", pedido: " É o que a questão pede.", achado: "" };

/** Uma frase por passo, para a lista na tela e para a IA. */
export function descreve(c: Construcao, p: Passo, medidas: Medidas = {}): string {
  const n = (i: number) => nomeDe(c, p.de[i]);
  const nome = nomeDe(c, p.id);
  const m = medidas[p.id];
  const v = m && "valor" in m ? m.valor : undefined;
  const em = m && "x" in m ? ` em (${numero(m.x)}; ${numero(m.y)})` : "";
  const mede = v === undefined ? "" : `, mede ${numero(v)}`;
  const raio = v === undefined ? "" : `, raio ${numero(v)}`;
  const reta = (i: number) => {
    const q = pega(c, p.de[i]);
    return q?.tipo === "segmento" ? `o segmento ${n(i)}` : q?.tipo === "semirreta" ? `a semirreta ${n(i)}` : ehCirculo(q) ? `o círculo ${n(i)}` : `a reta ${n(i)}`;
  };
  const aReta = (i: number) => reta(i).replace(/^o /, "ao ").replace(/^a /, "à ");
  const daReta = (i: number) => reta(i).replace(/^o /, "do ").replace(/^a /, "da ");
  const texto: Record<Tipo, () => string> = {
    ponto: () => `Ponto ${nome}${em}`,
    pontoEm: () => `${nome} é um ponto ${daReta(0)}${em && `,${em}`}`,
    encontro: () => `${nome} é o encontro ${daReta(0)} com ${reta(1)}${m && "some" in m ? ", mas eles não se cortam agora" : em && `,${em}`}`,
    medio: () => `${nome} é o ponto médio de ${n(0)} e ${n(1)}${em && `,${em}`}`,
    girado: () => `${nome} é ${n(0)} girado ${numero(p.valor ?? 0)}° em volta de ${n(1)}${em && `,${em}`}`,
    segmento: () => `Segmento ${nome}${mede}`,
    reta: () => `Reta ${nome}`,
    semirreta: () => `Semirreta de ${n(0)} passando por ${n(1)}`,
    poligono: () => `${p.de.length === 3 ? "Triângulo" : p.de.length === 4 ? "Quadrilátero" : "Polígono"} ${nome}`,
    circulo: () => `Círculo ${nome} de centro ${n(0)} que passa por ${n(1)}${raio}`,
    circuloRaio: () => `Círculo ${nome} de centro ${n(0)} e raio ${numero(p.valor ?? 0)}`,
    compasso: () => `Círculo ${nome} de centro ${n(2)} com a abertura ${n(0)}${n(1)}${raio}`,
    circulo3: () => `Círculo ${nome} que passa por ${n(0)}, ${n(1)} e ${n(2)}${raio}`,
    perpendicular: () => `${nome} é a perpendicular ${aReta(0)} que passa por ${n(1)}`,
    paralela: () => `${nome} é a paralela ${aReta(0)} que passa por ${n(1)}`,
    mediatriz: () => `${nome} é a mediatriz de ${n(0)}${n(1)}`,
    bissetriz: () => `${nome} é a bissetriz do ângulo ${n(0)}${n(1)}${n(2)}`,
    tangente: () => `${nome} é uma tangente ao círculo ${n(1)} que sai de ${n(0)}${m && "some" in m ? ", mas o ponto está dentro dele agora" : ""}`,
    tangenteEm: () => `${nome} é a tangente ao círculo ${n(1)} no ponto ${n(0)}`,
    distancia: () => `Distância de ${n(0)} a ${n(1)}${v === undefined ? "" : `: ${numero(v)}`}`,
    angulo: () => `Ângulo ${nome}${v === undefined ? "" : `: ${numero(v)}°`}`,
    area: () => `Área de ${n(0)}${v === undefined ? "" : `: ${numero(v)}`}`,
  };
  return `${texto[p.tipo]()}.${PAPEL_TEXTO[papelDe(p)]}`;
}

export const descreveTudo = (c: Construcao, medidas: Medidas = {}) => c.map((p) => descreve(c, p, medidas));

/** O que vai para a IA quando a pessoa pede para conferir a construção. */
export const textoDaConstrucao = (linhas: string[]) => `Construção geométrica feita no quadro do LemmaS:\n${linhas.join("\n")}`;

/* ---- Ferramentas ---- */

export type Alvo = "ponto" | "reta" | "circulo" | "poligono";

export interface Ferramenta {
  id: string;
  nome: string;
  grupo: string;
  /** O que tocar, em ordem, com a frase que aparece em cada vez. */
  pede: [Alvo, string][];
}

const pt = (frase: string): [Alvo, string] => ["ponto", frase];
export const FERRAMENTAS: Ferramenta[] = [
  { id: "mover", nome: "Mover", grupo: "Mexer", pede: [] },
  { id: "apagar", nome: "Apagar", grupo: "Mexer", pede: [] },
  { id: "ponto", nome: "Ponto", grupo: "Pontos", pede: [pt("Toque onde quer o ponto. Em cima de uma reta ou de um cruzamento, ele fica preso ali.")] },
  { id: "medio", nome: "Ponto médio", grupo: "Pontos", pede: [pt("Toque no primeiro ponto."), pt("Toque no segundo ponto.")] },
  { id: "segmento", nome: "Segmento", grupo: "Linhas", pede: [pt("Toque onde o segmento começa."), pt("Toque onde ele termina.")] },
  { id: "reta", nome: "Reta", grupo: "Linhas", pede: [pt("Toque em um ponto da reta."), pt("Toque em outro ponto dela.")] },
  { id: "semirreta", nome: "Semirreta", grupo: "Linhas", pede: [pt("Toque na origem."), pt("Toque em outro ponto dela.")] },
  { id: "poligono", nome: "Polígono", grupo: "Linhas", pede: [pt("Toque em cada vértice e volte ao primeiro para fechar.")] },
  { id: "circulo", nome: "Círculo", grupo: "Círculos", pede: [pt("Toque no centro."), pt("Toque em um ponto por onde ele passa.")] },
  { id: "circuloRaio", nome: "Raio dado", grupo: "Círculos", pede: [pt("Escreva o raio e toque no centro.")] },
  { id: "compasso", nome: "Compasso", grupo: "Círculos", pede: [pt("Abra o compasso: toque no primeiro ponto."), pt("Toque no segundo ponto da abertura."), pt("Agora toque no centro do círculo.")] },
  { id: "circulo3", nome: "Por 3 pontos", grupo: "Círculos", pede: [pt("Toque no primeiro ponto."), pt("Toque no segundo ponto."), pt("Toque no terceiro ponto.")] },
  { id: "perpendicular", nome: "Perpendicular", grupo: "Traçados", pede: [["reta", "Toque na reta ou no segmento de referência."], pt("Toque no ponto por onde ela passa.")] },
  { id: "paralela", nome: "Paralela", grupo: "Traçados", pede: [["reta", "Toque na reta ou no segmento de referência."], pt("Toque no ponto por onde ela passa.")] },
  { id: "mediatriz", nome: "Mediatriz", grupo: "Traçados", pede: [pt("Toque em uma ponta."), pt("Toque na outra ponta.")] },
  { id: "bissetriz", nome: "Bissetriz", grupo: "Traçados", pede: [pt("Toque em um lado do ângulo."), pt("Toque no vértice."), pt("Toque no outro lado.")] },
  { id: "tangente", nome: "Tangente", grupo: "Traçados", pede: [pt("Toque no ponto de onde ela sai."), ["circulo", "Toque no círculo."]] },
  { id: "anguloDado", nome: "Ângulo dado", grupo: "Traçados", pede: [pt("Escreva os graus e toque em um lado do ângulo."), pt("Toque no vértice.")] },
  { id: "distancia", nome: "Distância", grupo: "Medidas", pede: [pt("Toque no primeiro ponto."), pt("Toque no segundo ponto.")] },
  { id: "angulo", nome: "Ângulo", grupo: "Medidas", pede: [pt("Toque em um lado do ângulo."), pt("Toque no vértice."), pt("Toque no outro lado.")] },
  { id: "area", nome: "Área", grupo: "Medidas", pede: [["poligono", "Toque dentro do polígono."]] },
];

export const serve = (p: Passo | undefined, alvo: Alvo) => (alvo === "ponto" ? ehPonto(p) : alvo === "reta" ? ehReta(p) : alvo === "circulo" ? ehCirculo(p) : p?.tipo === "poligono");

/** Os toques acabaram: vira passo. Devolve a frase de erro quando não dá. */
export function conclui(c: Construcao, ferramenta: string, de: string[], valor?: number): { construcao: Construcao; id: string } | string {
  if (new Set(de).size !== de.length) return "Escolha pontos diferentes.";
  switch (ferramenta) {
    case "ponto":
      return { construcao: c, id: de[0] };
    case "poligono":
      return de.length < 3 ? "Um polígono precisa de pelo menos três vértices." : acrescentaPoligono(c, de);
    case "circuloRaio":
      return valor && valor > 0 ? acrescenta(c, { tipo: "circuloRaio", de, valor }) : "Escreva um raio maior que zero.";
    case "anguloDado": {
      if (!valor || Math.abs(valor) >= 360) return "Escreva um ângulo entre 0 e 360 graus.";
      const g = acrescenta(c, { tipo: "girado", de, valor });
      return acrescenta(g.construcao, { tipo: "semirreta", de: [de[1], g.id], papel: "achado" });
    }
    case "tangente": {
      const [ponto, circulo] = de;
      const p = pega(c, ponto)!;
      const k = pega(c, circulo)!;
      const noCirculo = p.de.includes(circulo) || (k.tipo === "circulo" && k.de[1] === ponto) || (k.tipo === "circulo3" && k.de.includes(ponto));
      if (k.tipo !== "circulo3" && k.de[k.tipo === "compasso" ? 2 : 0] === ponto) return "Do centro não sai tangente. Escolha outro ponto.";
      if (noCirculo) return acrescenta(c, { tipo: "tangenteEm", de });
      const uma = acrescenta(c, { tipo: "tangente", de, n: 0 });
      return acrescenta(uma.construcao, { tipo: "tangente", de, n: 1 });
    }
    default:
      return acrescenta(c, { tipo: ferramenta as Tipo, de });
  }
}

/* ---- Construções para começar ---- */

type Rascunho = (b: { ponto: (nome: string, x: number, y: number, papel?: Papel) => string; faz: (tipo: Tipo, de: string[], resto?: Partial<Passo>) => string; poligono: (...p: string[]) => string }) => void;

function monta(rascunho: Rascunho): Construcao {
  let c: Construcao = [];
  const faz = (tipo: Tipo, de: string[], resto: Partial<Passo> = {}) => {
    const r = acrescenta(c, { ...resto, tipo, de });
    c = r.construcao;
    return r.id;
  };
  rascunho({
    ponto: (nome, x, y, papel) => faz("ponto", [], { nome, x, y, papel }),
    faz,
    poligono: (...p) => {
      const r = acrescentaPoligono(c, p);
      c = r.construcao;
      return r.id;
    },
  });
  return c;
}

export const PRONTAS: { nome: string; construcao: () => Construcao }[] = [
  {
    nome: "Triângulo retângulo e a altura",
    construcao: () =>
      monta(({ ponto, faz, poligono }) => {
        const [a, b, c] = [ponto("A", 0, 0), ponto("B", 8, 0), ponto("C", 0, 6)];
        poligono(a, b, c);
        const bc = faz("segmento", [b, c]);
        const h = faz("encontro", [faz("perpendicular", [bc, a]), bc], { nome: "H" });
        faz("angulo", [b, a, c]);
        faz("distancia", [a, h], { papel: "pedido" });
      }),
  },
  {
    nome: "Mediatriz com régua e compasso",
    construcao: () =>
      monta(({ ponto, faz }) => {
        const [a, b] = [ponto("A", -3, 0), ponto("B", 3, 0)];
        const ab = faz("segmento", [a, b]);
        const [k1, k2] = [faz("circulo", [a, b]), faz("circulo", [b, a])];
        const [p, q] = [faz("encontro", [k1, k2], { n: 0, nome: "P" }), faz("encontro", [k1, k2], { n: 1, nome: "Q" })];
        const pq = faz("reta", [p, q], { papel: "pedido" });
        faz("encontro", [pq, ab], { nome: "M" });
      }),
  },
  {
    nome: "Círculo inscrito no triângulo",
    construcao: () =>
      monta(({ ponto, faz, poligono }) => {
        const [a, b, c] = [ponto("A", -5, -3), ponto("B", 5, -3), ponto("C", -1, 5)];
        poligono(a, b, c);
        const i = faz("encontro", [faz("bissetriz", [b, a, c]), faz("bissetriz", [a, b, c])], { nome: "I" });
        const ab = faz("segmento", [a, b]);
        const t = faz("encontro", [faz("perpendicular", [ab, i]), ab], { nome: "T" });
        faz("circulo", [i, t], { papel: "pedido" });
      }),
  },
  {
    nome: "Círculo que passa pelos três vértices",
    construcao: () =>
      monta(({ ponto, faz, poligono }) => {
        const [a, b, c] = [ponto("A", -4, -2), ponto("B", 4, -2), ponto("C", 2, 4)];
        poligono(a, b, c);
        const o = faz("encontro", [faz("mediatriz", [a, b]), faz("mediatriz", [b, c])], { nome: "O" });
        faz("circulo", [o, a], { papel: "pedido" });
      }),
  },
  {
    nome: "Ângulo central e ângulo inscrito",
    construcao: () =>
      monta(({ ponto, faz }) => {
        const o = ponto("O", 0, 0);
        const k = faz("circuloRaio", [o], { valor: 4 });
        const [a, b, p] = [
          faz("pontoEm", [k], { nome: "A", t: (-5 * Math.PI) / 6 }),
          faz("pontoEm", [k], { nome: "B", t: -Math.PI / 6 }),
          faz("pontoEm", [k], { nome: "P", t: 1.3 }),
        ];
        for (const [x, y] of [[o, a], [o, b], [p, a], [p, b]]) faz("segmento", [x, y]);
        faz("angulo", [a, o, b]);
        faz("angulo", [a, p, b], { papel: "pedido" });
      }),
  },
  {
    nome: "Tangentes por um ponto de fora",
    construcao: () =>
      monta(({ ponto, faz }) => {
        const [o, p] = [ponto("O", -2, 0), ponto("P", 5, 0)];
        const k = faz("circuloRaio", [o], { valor: 3 });
        const t1 = faz("tangente", [p, k], { n: 0, papel: "pedido" });
        const t2 = faz("tangente", [p, k], { n: 1, papel: "pedido" });
        const r1 = faz("perpendicular", [t1, o]);
        const a = faz("encontro", [r1, t1], { nome: "A" });
        const b = faz("encontro", [faz("perpendicular", [t2, o]), t2], { nome: "B" });
        faz("distancia", [p, a]);
        faz("distancia", [p, b]);
      }),
  },
];
