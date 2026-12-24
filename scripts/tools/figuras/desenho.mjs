// Ferramentas para desenhar a figura de um exemplo a partir das coordenadas dele.
// Tudo é dado em unidades da questão; `quadro` escolhe a escala (igual nos dois eixos) e devolve as funções.
// Camadas: "dado" (o que o enunciado deu), "pede" (o que se quer achar), "sol" (o que a resolução descobre).
import assert from "node:assert/strict";

export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const meio = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const mais = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const menos = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const vezes = (a, k) => [a[0] * k, a[1] * k];
export const polar = (c, r, graus) => [c[0] + r * Math.cos((graus * Math.PI) / 180), c[1] + r * Math.sin((graus * Math.PI) / 180)];
export const cruz = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Ângulo AVB, em graus. */
export const angulo = (a, v, b) => (Math.acos(Math.max(-1, Math.min(1, ((a[0] - v[0]) * (b[0] - v[0]) + (a[1] - v[1]) * (b[1] - v[1])) / dist(a, v) / dist(b, v)))) * 180) / Math.PI;
export const area = (p) => Math.abs(p.reduce((t, a, i) => t + a[0] * p[(i + 1) % p.length][1] - a[1] * p[(i + 1) % p.length][0], 0)) / 2;
/** Pé da perpendicular de P na reta AB. */
export const pe = (p, a, b) => meio(a, b, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / dist(a, b) ** 2);
/** Encontro das retas AB e CD. */
export const encontro = (a, b, c, d) => meio(a, b, cruz(c, d, a) / (cruz(c, d, a) - cruz(c, d, b)));
/** Terceiro vértice C, acima de AB, com |AC| = b e |BC| = a. */
export const terceiro = (A, B, b, a) => {
  const c = dist(A, B), x = (b * b + c * c - a * a) / (2 * c), y = Math.sqrt(b * b - x * x), u = vezes(menos(B, A), 1 / c);
  return [A[0] + u[0] * x - u[1] * y, A[1] + u[1] * x + u[0] * y];
};
export const circuncentro = (a, b, c) => {
  const d = 2 * cruz(a, b, c), n = (p) => p[0] ** 2 + p[1] ** 2;
  return [(n(a) * (b[1] - c[1]) + n(b) * (c[1] - a[1]) + n(c) * (a[1] - b[1])) / d, (n(a) * (c[0] - b[0]) + n(b) * (a[0] - c[0]) + n(c) * (b[0] - a[0])) / d];
};
export const incentro = (a, b, c) => {
  const A = dist(b, c), B = dist(a, c), C = dist(a, b), s = A + B + C;
  return [(A * a[0] + B * b[0] + C * c[0]) / s, (A * a[1] + B * b[1] + C * c[1]) / s];
};
/** Falha se o que foi desenhado não mede o que o enunciado ou a resposta diz. */
export const perto = (medido, esperado, nome) => assert.ok(Math.abs(medido - esperado) <= 1e-6 * Math.max(1, Math.abs(esperado)), `${nome}: desenhado ${medido}, esperado ${esperado}`);

const n = (v) => String(+v.toFixed(1));
const LADO = { c: [0, -9, "middle"], b: [0, 21, "middle"], d: [10, 6, "start"], e: [-10, 6, "end"], m: [0, 6, "middle"], cd: [8, -7, "start"], ce: [-8, -7, "end"], bd: [8, 19, "start"], be: [-8, 19, "end"] };
const escapa = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// *x* sai em itálico de matemática, e a raiz ganha o traço em cima: √2, √{13}
const rico = (t) => escapa(t).replace(/\*′/g, "′*").replace(/\*(.+?)\*/g, "<tspan class=\"m\">$1</tspan>").replace(/√(?:\{([^}]+)\}|(\d+))/g, (_, a, b) => `√<tspan class="raiz">${a ?? b}</tspan>`);

export function quadro([x0, x1, y0, y1], { l = 360, alto = 270, borda = 34 } = {}) {
  const k = Math.min((l - 2 * borda) / (x1 - x0), (alto - 2 * borda) / (y1 - y0));
  const a = Math.round((y1 - y0) * k + 2 * borda), ox = (l - (x1 - x0) * k) / 2;
  const f = ([x, y]) => [ox + (x - x0) * k, a - borda - (y - y0) * k];
  const pts = (ps) => ps.map((p) => f(p).map(n).join(",")).join(" ");
  const camada = { dado: "", pede: "", sol: "", pergunta: "" };
  // As áreas ficam por baixo de todas as linhas, inclusive as que só aparecem com a resolução
  const fundo = { dado: "", pede: "", sol: "", pergunta: "" };
  const pinta = (onde, s) => { assert.ok(onde in fundo, `camada ${onde}`); fundo[onde] += s; };
  // onde: "dado" fica sempre; "pergunta" some quando a resolução abre; "sol" só aparece com ela
  const poe = (onde, s) => { assert.ok(onde in camada, `camada ${onde}`); camada[onde] += s; };
  const cor = (c) => (c === "pergunta" ? "pede" : c);
  const vaiPx = (v, p, r) => { const q = f(v), w = f(p), d = dist(q, w); return [q[0] + ((w[0] - q[0]) * r) / d, q[1] + ((w[1] - q[1]) * r) / d]; };
  const px = (ps) => ps.map((p) => p.map(n).join(",")).join(" ");
  return {
    k,
    /** Segmento. estilo: "tracejo", "fino", "apoio" (cinza) ou "grosso", juntos com espaço. */
    seg: (p, q, c = "dado", estilo = "") => poe(c, `<polyline class="${cor(c)} ${estilo}" points="${pts([p, q])}"/>`),
    linha: (ps, c = "dado", estilo = "") => poe(c, `<polyline class="${cor(c)} ${estilo}" points="${pts(ps)}"/>`),
    poli: (ps, c = "dado", estilo = "") => poe(c, `<polygon class="${cor(c)} ${estilo}" points="${pts(ps)}"/>`),
    /** Região pintada de azul claro, sem contorno. Fica sempre por baixo das linhas. */
    regiao: (ps, c = "dado") => pinta(c, `<polygon class="area" points="${pts(ps)}"/>`),
    circ: (o, r, c = "dado", estilo = "") => poe(c, `<circle class="${cor(c)} ${estilo}" cx="${n(f(o)[0])}" cy="${n(f(o)[1])}" r="${n(r * k)}"/>`),
    disco: (o, r, c = "dado") => pinta(c, `<circle class="area" cx="${n(f(o)[0])}" cy="${n(f(o)[1])}" r="${n(r * k)}"/>`),
    /** Gráfico de função entre a e b. */
    curva: (g, a1, b1, c = "dado", estilo = "") => poe(c, `<polyline class="${cor(c)} ${estilo}" points="${pts(Array.from({ length: 61 }, (_, i) => { const x = a1 + ((b1 - a1) * i) / 60; return [x, g(x)]; }))}"/>`),
    /** Arco de circunferência de t0 a t1 graus, em unidades da questão. */
    arco: (o, r, t0, t1, c = "dado", estilo = "") => poe(c, `<polyline class="${cor(c)} ${estilo}" points="${pts(Array.from({ length: 41 }, (_, i) => polar(o, r, t0 + ((t1 - t0) * i) / 40)))}"/>`),
    ponto: (p, c = "dado") => poe(c, `<circle class="${cor(c)}P" cx="${n(f(p)[0])}" cy="${n(f(p)[1])}" r="4"/>`),
    /** Marca de ângulo reto em v, entre as direções de a e b. */
    reto: (a1, v, b1, c = "dado") => { const t = Math.min(12, 0.35 * k * Math.min(dist(a1, v), dist(b1, v))), p = vaiPx(v, a1, t), q = vaiPx(v, b1, t), w = f(v); poe(c, `<polyline class="${cor(c)} fino" points="${px([p, [p[0] + q[0] - w[0], p[1] + q[1] - w[1]], q])}"/>`); },
    /** Arquinho do ângulo AVB. `raio` em pixels; o texto, se vier, fica na bissetriz. */
    ang: (a1, v, b1, texto = "", c = "dado", raio = 24) => {
      const p = vaiPx(v, a1, raio), q = vaiPx(v, b1, raio), w = f(v), vira = (p[0] - w[0]) * (q[1] - w[1]) - (p[1] - w[1]) * (q[0] - w[0]) > 0 ? 1 : 0;
      poe(c, `<path class="${cor(c)} fino" d="M${px([p])}A${raio},${raio} 0 0 ${vira} ${px([q])}"/>`);
      if (texto) { const m = [p[0] + q[0] - 2 * w[0], p[1] + q[1] - 2 * w[1]], d = Math.hypot(...m) || 1; poe(c, `<text class="${cor(c)}T" x="${n(w[0] + (m[0] / d) * (raio + 17))}" y="${n(w[1] + (m[1] / d) * (raio + 17) + 6)}" text-anchor="middle">${rico(texto)}</text>`); }
    },
    /** Texto junto de um ponto. lado: c(ima) b(aixo) d(ireita) e(squerda) m(eio) cd ce bd be. dx, dy em pixels. */
    txt: (p, t, lado = "m", c = "dado", dx = 0, dy = 0) => { const [x, y, anc] = LADO[lado], q = f(p); poe(c, `<text class="${cor(c)}T" x="${n(q[0] + x + dx)}" y="${n(q[1] + y + dy)}" text-anchor="${anc}">${rico(t)}</text>`); },
    /** Medida escrita ao lado do segmento, do lado de fora em relação ao ponto `dentro`. */
    cota: (p, q, t, dentro, c = "dado", folga = 15, onde = 0.5) => {
      const P = f(p), Q = f(q), M = meio(P, Q, onde), d = dist(P, Q); let u = [-(Q[1] - P[1]) / d, (Q[0] - P[0]) / d]; const D = f(dentro);
      if ((D[0] - M[0]) * u[0] + (D[1] - M[1]) * u[1] > 0) u = [-u[0], -u[1]];
      const anc = u[0] > 0.35 ? "start" : u[0] < -0.35 ? "end" : "middle", g = anc === "middle" ? folga : folga - 5;
      poe(c, `<text class="${cor(c)}T" x="${n(M[0] + u[0] * g)}" y="${n(M[1] + u[1] * g + 6)}" text-anchor="${anc}">${rico(t)}</text>`);
    },
    /** Tracinhos de lados iguais. */
    igual: (p, q, quantos = 1, c = "dado") => { const P = f(p), Q = f(q), d = dist(P, Q), u = [(Q[0] - P[0]) / d, (Q[1] - P[1]) / d], M = meio(P, Q); for (let i = 0; i < quantos; i++) { const s = (i - (quantos - 1) / 2) * 5, m = [M[0] + u[0] * s, M[1] + u[1] * s]; poe(c, `<polyline class="${cor(c)} fino" points="${px([[m[0] - u[1] * 6, m[1] + u[0] * 6], [m[0] + u[1] * 6, m[1] - u[0] * 6]])}"/>`); } },
    /** Eixos cartesianos que passam pela origem, com x e y nas pontas. */
    eixos: ([a0, a1], [b0, b1]) => { const q = f([a1, 0]), w = f([0, b1]); poe("dado", `<polyline class="apoio" points="${pts([[a0, 0], [a1, 0]])}"/><polyline class="apoio" points="${pts([[0, b0], [0, b1]])}"/><text class="fracoT" x="${n(q[0] + 6)}" y="${n(q[1] + 5)}" text-anchor="start"><tspan class="m">x</tspan></text><text class="fracoT" x="${n(w[0])}" y="${n(w[1] - 7)}" text-anchor="middle"><tspan class="m">y</tspan></text>`); },
    pronta: (alt) => { assert.ok(alt && alt.length > 15 && !/[—–]/.test(alt), "alt"); return { v: [l, a], alt, fundo: fundo.sol, dado: fundo.dado + fundo.pede + fundo.pergunta + camada.dado + camada.pede, pergunta: camada.pergunta, sol: camada.sol }; },
  };
}
