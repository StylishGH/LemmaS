/** As contas do quadro de geometria: de passos para formas com coordenadas. Tudo por fórmula fechada. */
import type { Construcao, Medidas, Passo } from "./geometria";

export interface Pt {
  x: number;
  y: number;
}

export type Forma =
  | { t: "ponto"; x: number; y: number }
  /** a + s·d, com s entre `de` e `ate`: segmento 0 a 1, semirreta 0 a ∞, reta de -∞ a ∞. */
  | { t: "linha"; a: Pt; d: Pt; de: number; ate: number }
  | { t: "circulo"; c: Pt; r: number }
  | { t: "poligono"; pts: Pt[] }
  | { t: "distancia"; a: Pt; b: Pt; valor: number }
  | { t: "angulo"; a: Pt; v: Pt; b: Pt; valor: number }
  | { t: "area"; em: Pt; valor: number };

/** null: a construção existe, mas não dá para desenhar agora (círculos que não se cortam, por exemplo). */
export type Formas = Map<string, Forma | null>;
type Linha = Extract<Forma, { t: "linha" }>;
type Circulo = Extract<Forma, { t: "circulo" }>;

const mais = (a: Pt, b: Pt, k = 1): Pt => ({ x: a.x + k * b.x, y: a.y + k * b.y });
const menos = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const interno = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y;
const cruz = (a: Pt, b: Pt) => a.x * b.y - a.y * b.x;
const vira = (a: Pt): Pt => ({ x: -a.y, y: a.x });
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const EPS = 1e-9;

export const noLugar = (l: Linha, s: number) => mais(l.a, l.d, s);
const cabe = (l: Linha, s: number) => s >= l.de - 1e-7 && s <= l.ate + 1e-7;

const linha = (a: Pt, d: Pt, de = -Infinity, ate = Infinity): Linha | null => (Math.hypot(d.x, d.y) < EPS ? null : { t: "linha", a, d, de, ate });

function linhaComLinha(p: Linha, q: Linha): Pt[] {
  const den = cruz(p.d, q.d);
  if (Math.abs(den) < EPS * Math.hypot(p.d.x, p.d.y) * Math.hypot(q.d.x, q.d.y)) return [];
  const v = menos(q.a, p.a);
  const s = cruz(v, q.d) / den;
  return cabe(p, s) && cabe(q, cruz(v, p.d) / den) ? [noLugar(p, s)] : [];
}

/** Raiz que perdoa o arredondamento: na tangência, -1e-16 é zero. */
const raiz = (v: number, escala: number) => (v < 0 && v > -1e-10 * escala ? 0 : Math.sqrt(v));

function linhaComCirculo(l: Linha, k: Circulo): (Pt | null)[] {
  const v = menos(l.a, k.c);
  const a = interno(l.d, l.d);
  const b = interno(v, l.d);
  const r = raiz(b * b - a * (interno(v, v) - k.r * k.r), a * k.r * k.r);
  return [(-b - r) / a, (-b + r) / a].map((s) => (Number.isNaN(s) || !cabe(l, s) ? null : noLugar(l, s)));
}

function circuloComCirculo(p: Circulo, q: Circulo): (Pt | null)[] {
  const v = menos(q.c, p.c);
  const d = Math.hypot(v.x, v.y);
  if (d < EPS) return [null, null];
  const a = (d * d + p.r * p.r - q.r * q.r) / (2 * d);
  const h = raiz(p.r * p.r - a * a, p.r * p.r);
  if (Number.isNaN(h)) return [null, null];
  const m = mais(p.c, v, a / d);
  return [mais(m, vira(v), h / d), mais(m, vira(v), -h / d)];
}

/** Onde duas curvas se cortam. A posição na lista é o `n` do passo, e não troca enquanto se arrasta. */
export function encontros(p: Forma, q: Forma): (Pt | null)[] {
  if (p.t === "linha" && q.t === "linha") return linhaComLinha(p, q);
  if (p.t === "linha" && q.t === "circulo") return linhaComCirculo(p, q);
  if (p.t === "circulo" && q.t === "linha") return linhaComCirculo(q, p);
  if (p.t === "circulo" && q.t === "circulo") return circuloComCirculo(p, q);
  return [];
}

/** O lugar da curva mais perto de um ponto, como parâmetro. */
export function projeta(f: Forma, p: Pt): number {
  if (f.t === "circulo") return Math.atan2(p.y - f.c.y, p.x - f.c.x);
  if (f.t === "linha") return Math.min(f.ate, Math.max(f.de, interno(menos(p, f.a), f.d) / interno(f.d, f.d)));
  return 0;
}

export function naCurva(f: Forma, t: number): Pt | null {
  if (f.t === "circulo") return { x: f.c.x + f.r * Math.cos(t), y: f.c.y + f.r * Math.sin(t) };
  return f.t === "linha" ? noLugar(f, t) : null;
}

export function areaDe(pts: Pt[]) {
  let s = 0;
  pts.forEach((p, i) => (s += cruz(p, pts[(i + 1) % pts.length])));
  return Math.abs(s) / 2;
}

function seCruza(pts: Pt[]) {
  const n = pts.length;
  const lado = (i: number) => linha(pts[i], menos(pts[(i + 1) % n], pts[i]), 0, 1);
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b] = [lado(i), lado(j)];
      if (a && b && linhaComLinha(a, b).length) return true;
    }
  return false;
}

function calculaUm(p: Passo, pega: (i: number) => Forma | null): Forma | null {
  const formas = p.de.map((_, i) => pega(i));
  if (formas.some((f) => !f)) return null;
  const P = (i: number) => formas[i] as Extract<Forma, { t: "ponto" }>;
  const ponto = (q?: Pt | null): Forma | null => (q && Number.isFinite(q.x) && Number.isFinite(q.y) ? { t: "ponto", x: q.x, y: q.y } : null);
  const circulo = (c: Pt, r: number): Forma | null => (r > EPS ? { t: "circulo", c: { x: c.x, y: c.y }, r } : null);
  switch (p.tipo) {
    case "ponto":
      return ponto({ x: p.x ?? 0, y: p.y ?? 0 });
    case "pontoEm":
      return ponto(naCurva(formas[0]!, p.t ?? 0));
    case "encontro":
      return ponto(encontros(formas[0]!, formas[1]!)[p.n ?? 0]);
    case "medio":
      return ponto({ x: (P(0).x + P(1).x) / 2, y: (P(0).y + P(1).y) / 2 });
    case "girado": {
      const g = ((p.valor ?? 0) * Math.PI) / 180;
      const v = menos(P(0), P(1));
      return ponto(mais(mais(P(1), v, Math.cos(g)), vira(v), Math.sin(g)));
    }
    case "segmento":
      return linha(P(0), menos(P(1), P(0)), 0, 1);
    case "reta":
      return linha(P(0), menos(P(1), P(0)));
    case "semirreta":
      return linha(P(0), menos(P(1), P(0)), 0);
    case "perpendicular":
      return linha(P(1), vira((formas[0] as Linha).d));
    case "paralela":
      return linha(P(1), (formas[0] as Linha).d);
    case "mediatriz":
      return linha({ x: (P(0).x + P(1).x) / 2, y: (P(0).y + P(1).y) / 2 }, vira(menos(P(1), P(0))));
    case "bissetriz": {
      const [u, v] = [menos(P(0), P(1)), menos(P(2), P(1))];
      const [nu, nv] = [Math.hypot(u.x, u.y), Math.hypot(v.x, v.y)];
      if (nu < EPS || nv < EPS) return null;
      const s = { x: u.x / nu + v.x / nv, y: u.y / nu + v.y / nv };
      return linha(P(1), Math.hypot(s.x, s.y) < 1e-7 ? vira(u) : s);
    }
    case "tangente": {
      const k = formas[1] as Circulo;
      const v = menos(P(0), k.c);
      const d2 = interno(v, v);
      const h = raiz(d2 - k.r * k.r, d2);
      if (Number.isNaN(h) || d2 < EPS) return null;
      if (h < 1e-6) return linha(P(0), vira(v));
      const sinal = p.n ? -1 : 1;
      const toque = mais(mais(k.c, v, (k.r * k.r) / d2), vira(v), (sinal * k.r * h) / d2);
      return linha(P(0), menos(toque, P(0)));
    }
    case "tangenteEm":
      return linha(P(0), vira(menos(P(0), (formas[1] as Circulo).c)));
    case "circulo":
      return circulo(P(0), dist(P(0), P(1)));
    case "circuloRaio":
      return circulo(P(0), p.valor ?? 0);
    case "compasso":
      return circulo(P(2), dist(P(0), P(1)));
    case "circulo3": {
      const [b, c] = [menos(P(1), P(0)), menos(P(2), P(0))];
      const den = 2 * cruz(b, c);
      if (Math.abs(den) < 1e-9 * (interno(b, b) + interno(c, c))) return null;
      const [bb, cc] = [interno(b, b), interno(c, c)];
      const o = { x: (c.y * bb - b.y * cc) / den, y: (b.x * cc - c.x * bb) / den };
      return circulo(mais(P(0), o), Math.hypot(o.x, o.y));
    }
    case "poligono":
      return { t: "poligono", pts: formas.map((_, i) => ({ x: P(i).x, y: P(i).y })) };
    case "distancia":
      return { t: "distancia", a: P(0), b: P(1), valor: dist(P(0), P(1)) };
    case "angulo": {
      const [u, v] = [menos(P(0), P(1)), menos(P(2), P(1))];
      if (Math.hypot(u.x, u.y) < EPS || Math.hypot(v.x, v.y) < EPS) return null;
      return { t: "angulo", a: P(0), v: P(1), b: P(2), valor: (Math.atan2(Math.abs(cruz(u, v)), interno(u, v)) * 180) / Math.PI };
    }
    case "area": {
      const { pts } = formas[0] as Extract<Forma, { t: "poligono" }>;
      if (seCruza(pts)) return null;
      return { t: "area", em: { x: pts.reduce((s, q) => s + q.x, 0) / pts.length, y: pts.reduce((s, q) => s + q.y, 0) / pts.length }, valor: areaDe(pts) };
    }
  }
}

export function calcula(c: Construcao): Formas {
  const formas: Formas = new Map();
  for (const p of c) formas.set(p.id, calculaUm(p, (i) => formas.get(p.de[i]) ?? null));
  return formas;
}

/** O que cada passo mede, para a frase que descreve a construção. */
export function medidas(formas: Formas): Medidas {
  const m: Medidas = {};
  for (const [id, f] of formas) {
    if (!f) m[id] = { some: true };
    else if (f.t === "ponto") m[id] = { x: f.x, y: f.y };
    else if (f.t === "circulo") m[id] = { valor: f.r };
    else if (f.t === "linha" && f.ate === 1) m[id] = { valor: Math.hypot(f.d.x, f.d.y) };
    else if ("valor" in f) m[id] = { valor: f.valor };
  }
  return m;
}

export function longeDe(f: Forma, p: Pt): number {
  if (f.t === "ponto") return dist(f, p);
  if (f.t === "circulo") return Math.abs(dist(f.c, p) - f.r);
  if (f.t === "linha") return dist(noLugar(f, projeta(f, p)), p);
  return Infinity;
}

export function dentro(pts: Pt[], p: Pt) {
  let sim = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = [pts[i], pts[j]];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) sim = !sim;
  }
  return sim;
}

/** Onde fica o texto de uma medida. `px` é quanto vale um pixel no quadro. */
export function lugarDoTexto(f: Forma, px: number): Pt | null {
  if (f.t === "area") return f.em;
  if (f.t === "distancia") {
    const d = f.valor || 1;
    let n = { x: -(f.b.y - f.a.y) / d, y: (f.b.x - f.a.x) / d };
    if (n.y < 0 || (n.y === 0 && n.x < 0)) n = { x: -n.x, y: -n.y };
    return mais({ x: (f.a.x + f.b.x) / 2, y: (f.a.y + f.b.y) / 2 }, n, 16 * px);
  }
  if (f.t === "angulo") {
    const [u, v] = [menos(f.a, f.v), menos(f.b, f.v)];
    const [nu, nv] = [Math.hypot(u.x, u.y), Math.hypot(v.x, v.y)];
    let s = { x: u.x / nu + v.x / nv, y: u.y / nu + v.y / nv };
    if (Math.hypot(s.x, s.y) < 1e-6) s = vira(u);
    // Ângulo fechado: o texto precisa ir mais longe para não cair em cima dos lados
    const abre = Math.max(0.3, Math.sin((f.valor * Math.PI) / 360));
    return mais(f.v, s, (Math.max(44, 20 / abre) * px) / Math.hypot(s.x, s.y));
  }
  return null;
}

/** Passo da grade: 1, 2 ou 5 vezes uma potência de 10, com pelo menos `minimo` pixels. */
export function passoDaGrade(px: number, minimo = 34) {
  const alvo = px * minimo;
  const base = 10 ** Math.floor(Math.log10(alvo));
  return [1, 2, 5, 10].map((k) => k * base).find((v) => v >= alvo - 1e-12) ?? 10 * base;
}
