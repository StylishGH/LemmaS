/** O que um toque no quadro faz, sem saber de tela: recebe a posição em unidades do quadro. */
import { acrescenta, conclui, ehCirculo, ehMedida, ehPonto, ehReta, FERRAMENTAS, serve, type Construcao, type Passo } from "./geometria";
import { calcula, dentro, dist, encontros, longeDe, lugarDoTexto, naCurva, projeta, type Formas, type Pt } from "./geometria-calculo";

export interface Mesa {
  /** Quanto vale um pixel em unidades do quadro. */
  px: number;
  /** Até quantos pixels um toque "acerta" um objeto. O dedo é menos preciso que o mouse. */
  alcance: number;
  /** Passo do ímã, ou null com ele desligado. */
  ima: number | null;
}

/** Um traçado pela metade: os pontos já postos e os objetos já escolhidos. */
export interface Andamento {
  construcao: Construcao;
  escolhidos: string[];
}

export const noIma = (p: Pt, ima: number | null): Pt => {
  if (!ima) return { x: p.x, y: p.y };
  const casas = Math.max(0, 1 - Math.floor(Math.log10(ima)));
  const f = (v: number) => Number((Math.round(v / ima) * ima).toFixed(casas)) || 0;
  return { x: f(p.x), y: f(p.y) };
};

const maisPerto = (c: Construcao, formas: Formas, p: Pt, serveParaMim: (q: Passo) => boolean, limite: number) => {
  let melhor: Passo | undefined;
  let menor = limite;
  for (const q of c) {
    const f = formas.get(q.id);
    if (!f || !serveParaMim(q)) continue;
    const d = longeDe(f, p);
    if (d <= menor) [melhor, menor] = [q, d];
  }
  return melhor;
};

/** O objeto embaixo do toque: ponto ganha de medida, que ganha de linha, que ganha de área. */
export function acerta(c: Construcao, formas: Formas, p: Pt, mesa: Mesa): Passo | undefined {
  const limite = mesa.alcance * mesa.px;
  const ponto = maisPerto(c, formas, p, ehPonto, limite * 1.4);
  if (ponto) return ponto;
  const medida = c.findLast((q) => {
    const f = ehMedida(q) && formas.get(q.id);
    const onde = f && lugarDoTexto(f, mesa.px);
    return onde && dist(onde, p) <= 18 * mesa.px;
  });
  if (medida) return medida;
  return (
    maisPerto(c, formas, p, (q) => ehReta(q) || ehCirculo(q), limite) ??
    c.findLast((q) => {
      const f = formas.get(q.id);
      return f?.t === "poligono" && dentro(f.pts, p);
    })
  );
}

/** Usa o ponto que está ali; senão prende no cruzamento ou na linha; senão põe um ponto solto. */
export function pontoAqui(c: Construcao, p: Pt, mesa: Mesa): { construcao: Construcao; id: string } {
  const formas = calcula(c);
  const limite = mesa.alcance * mesa.px;
  const existente = maisPerto(c, formas, p, ehPonto, limite * 1.4);
  if (existente) return { construcao: c, id: existente.id };

  const curvas = c.filter((q) => (ehReta(q) || ehCirculo(q)) && formas.get(q.id) && longeDe(formas.get(q.id)!, p) <= limite * 1.4);
  let cruzamento: { de: string[]; n?: 0 | 1; d: number } | undefined;
  curvas.forEach((a, i) =>
    curvas.slice(i + 1).forEach((b) => {
      const [fa, fb] = [formas.get(a.id)!, formas.get(b.id)!];
      encontros(fa, fb).forEach((e, n) => {
        const d = e ? dist(e, p) : Infinity;
        if (d <= limite * 1.4 && d < (cruzamento?.d ?? Infinity)) cruzamento = { de: [a.id, b.id], d, ...(fa.t === "linha" && fb.t === "linha" ? {} : { n: n as 0 | 1 }) };
      });
    }),
  );
  if (cruzamento) return acrescenta(c, { tipo: "encontro", de: cruzamento.de, n: cruzamento.n });

  const curva = maisPerto(c, formas, p, (q) => ehReta(q) || ehCirculo(q), limite);
  if (curva) return acrescenta(c, { tipo: "pontoEm", de: [curva.id], t: prende(formas, curva.id, p, mesa) });
  return acrescenta(c, { tipo: "ponto", de: [], ...noIma(p, mesa.ima) });
}

/** Lugar na curva; com o ímã, prefere o ponto da grade se a curva passa por ele. */
export function prende(formas: Formas, curva: string, p: Pt, mesa: Mesa) {
  const f = formas.get(curva)!;
  const grade = noIma(p, mesa.ima);
  return projeta(f, mesa.ima && longeDe(f, grade) < 1e-9 ? grade : p);
}

/**
 * Um toque com uma ferramenta na mão. Devolve o andamento, ou `pronto` quando o traçado terminou.
 * `erro` explica o que não deu; o andamento volta como estava.
 */
export function toca(antes: Andamento, ferramenta: string, p: Pt, mesa: Mesa, valor?: number): Andamento & { pronto?: string; erro?: string } {
  const f = FERRAMENTAS.find((q) => q.id === ferramenta);
  if (!f?.pede.length) return antes;
  const poligono = ferramenta === "poligono";
  const [alvo, frase] = f.pede[poligono ? 0 : antes.escolhidos.length];
  let { construcao } = antes;
  let id: string;
  if (alvo === "ponto") ({ construcao, id } = pontoAqui(construcao, p, mesa));
  else {
    const formas = calcula(construcao);
    const achado =
      alvo === "poligono"
        ? construcao.findLast((q) => {
            const g = formas.get(q.id);
            return g?.t === "poligono" && dentro(g.pts, p);
          })
        : maisPerto(construcao, formas, p, (q) => serve(q, alvo), mesa.alcance * 1.4 * mesa.px);
    if (!achado) return { ...antes, erro: frase };
    id = achado.id;
  }
  if (poligono) {
    if (id !== antes.escolhidos[0]) {
      return antes.escolhidos.includes(id) ? { ...antes, erro: "Para fechar, volte ao primeiro vértice." } : { construcao, escolhidos: [...antes.escolhidos, id] };
    }
    if (antes.escolhidos.length < 3) return { ...antes, erro: "Um polígono precisa de pelo menos três vértices." };
  }
  const escolhidos = poligono ? antes.escolhidos : [...antes.escolhidos, id];
  if (!poligono && antes.escolhidos.includes(id)) return { ...antes, erro: "Escolha pontos diferentes." };
  if (!poligono && escolhidos.length < f.pede.length) return { construcao, escolhidos };
  const fim = conclui(construcao, ferramenta, escolhidos, valor);
  return typeof fim === "string" ? { ...antes, erro: fim } : { construcao: fim.construcao, escolhidos: [], pronto: fim.id };
}

/** Os pontos soltos que se movem quando a pessoa arrasta este objeto. Vazio: ele depende de outros e não se arrasta. */
export function seguram(c: Construcao, p: Passo): Passo[] {
  if (p.tipo === "ponto" || p.tipo === "pontoEm") return [p];
  if (!["segmento", "reta", "semirreta", "circulo", "circuloRaio", "circulo3", "poligono"].includes(p.tipo)) return [];
  const pais = p.de.map((id) => c.find((q) => q.id === id)!);
  return pais.every((q) => q.tipo === "ponto") ? pais : [];
}

/** Arrasta de `de` até `ate`. Ponto preso escorrega na curva; objeto inteiro anda sem mudar de forma. */
export function arrasta(c: Construcao, id: string, de: Pt, ate: Pt, mesa: Mesa): Construcao {
  const alvo = c.find((q) => q.id === id);
  if (!alvo) return c;
  if (alvo.tipo === "pontoEm") {
    const formas = calcula(c);
    if (!formas.get(alvo.de[0])) return c;
    const t = prende(formas, alvo.de[0], ate, mesa);
    return c.map((q) => (q.id === id ? { ...q, t } : q));
  }
  const movidos = new Set(seguram(c, alvo).map((q) => q.id));
  if (!movidos.size) return c;
  const passo = noIma({ x: ate.x - de.x, y: ate.y - de.y }, mesa.ima);
  return c.map((q) => {
    if (!movidos.has(q.id)) return q;
    return { ...q, ...(alvo.tipo === "ponto" ? noIma(ate, mesa.ima) : { x: (q.x ?? 0) + passo.x, y: (q.y ?? 0) + passo.y }) };
  });
}

/** Um pouco para o lado, pelas setas do teclado. */
export function empurra(c: Construcao, id: string, dx: number, dy: number, mesa: Mesa): Construcao {
  const f = calcula(c).get(id);
  const p = c.find((q) => q.id === id);
  if (!p || f?.t !== "ponto") return c;
  if (p.tipo === "ponto") return c.map((q) => (q.id === id ? { ...q, x: Number(((q.x ?? 0) + dx).toFixed(6)), y: Number(((q.y ?? 0) + dy).toFixed(6)) } : q));
  if (p.tipo !== "pontoEm") return c;
  const curva = calcula(c).get(p.de[0]);
  const t = curva && projeta(curva, { x: f.x + dx, y: f.y + dy });
  return curva && naCurva(curva, t!) ? arrasta(c, id, f, naCurva(curva, t!)!, { ...mesa, ima: null }) : c;
}
