import { quadro, perto, dist, angulo, area, meio, mais, menos, vezes, polar, pe, encontro, terceiro, circuncentro, incentro } from "../desenho.mjs";

import assert from "node:assert/strict";

const { PI, sin, cos, sqrt, acos, atan2 } = Math;
const G = PI / 180;

// vetores no espaço
const soma = (...v) => v.reduce((t, a) => t.map((x, i) => x + a[i]), [0, 0, 0]);
const esc = (a, k) => a.map((x) => x * k);
const escalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = (a) => sqrt(escalar(a, a));
const uni = (a) => esc(a, 1 / norma(a));
const dif = (a, b) => soma(a, esc(b, -1));
const entre = (a, b) => acos(Math.max(-1, Math.min(1, escalar(uni(a), uni(b))))) / G;
/** Vista ortográfica de azimute az e elevação el (graus). */
const vista = (az, el) => {
  const v = [cos(el * G) * cos(az * G), cos(el * G) * sin(az * G), sin(el * G)];
  const r = [-sin(az * G), cos(az * G), 0], w = vet(v, r);
  return { v, f: (p) => [escalar(p, r), escalar(p, w)], z: (p) => escalar(p, v) };
};
/** Arco de círculo máximo entre os vetores unitários a e b, raio R. */
const geodesica = (a, b, R) => {
  const t = entre(a, b) * G;
  return Array.from({ length: 41 }, (_, i) => esc(soma(esc(a, sin((1 - i / 40) * t)), esc(b, sin((i / 40) * t))), R / sin(t)));
};
/** Ângulo do triângulo esférico no vértice v. */
const angEsf = (a, v, b) => entre(vet(vet(v, a), v), vet(vet(v, b), v));
/** Quebra a curva em trechos conforme o teste. */
const trechos = (ps, teste) => {
  const out = [];
  ps.forEach((p, i) => {
    const t = teste(p);
    if (!out.length || out.at(-1).t !== t) out.push({ t, ps: i ? [ps[i - 1], p] : [p] });
    else out.at(-1).ps.push(p);
  });
  return out;
};
const equador = (R) => Array.from({ length: 145 }, (_, i) => [R * cos(i * 2.5 * G), R * sin(i * 2.5 * G), 0]);

/** Triângulo esférico visto de frente. Devolve o quadro e os vértices desenhados. */
const esferico = (R, A, B, C, folga = 1.08) => {
  const c = uni(soma(A, B, C));
  const az = atan2(c[1], c[0]) / G, el = Math.asin(c[2]) / G;
  const V = vista(az, el);
  const q = quadro([-R * folga, R * folga, -R * folga, R * folga], { borda: 18 });
  const P = [A, B, C].map((u) => V.f(esc(u, R)));
  const lados = [geodesica(B, C, R), geodesica(C, A, R), geodesica(A, B, R)];
  q.regiao([...lados[2], ...lados[0], ...lados[1]].map(V.f));
  q.circ([0, 0], R, "dado", "apoio");
  lados.forEach((l) => q.linha(l.map(V.f)));
  return { q, V, P, lados };
};
/** Ponto a `graus` da direção do vértice v para dentro do triângulo, para escrever o ângulo. */
const dentroDe = (P, i, lados, V, quanto) => {
  const v = P[i], vizinho = (l, fim) => V.f(l[fim ? l.length - 1 - quanto : quanto]);
  // lados[0] = BC, lados[1] = CA, lados[2] = AB
  const par = [[vizinho(lados[2], false), vizinho(lados[1], true)], [vizinho(lados[0], false), vizinho(lados[2], true)], [vizinho(lados[1], false), vizinho(lados[0], true)]][i];
  return [par[0], v, par[1]];
};

/** Perspectiva cavaleira: x largura, y altura, z fundo. */
const cav = ([x, y, z]) => [x + 0.5 * z * cos(35 * G), y + 0.5 * z * sin(35 * G)];
const caixa = (q, a, h, p) => {
  const v = (i, j, k) => cav([i * a, j * h, k * p]);
  [[[0, 0, 0], [1, 0, 0]], [[1, 0, 0], [1, 1, 0]], [[1, 1, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 0]], [[0, 1, 0], [0, 1, 1]], [[1, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 1], [1, 1, 1]], [[1, 0, 1], [1, 1, 1]]].forEach(([s, t]) => q.seg(v(...s), v(...t)));
  [[[0, 0, 1], [0, 0, 0]], [[0, 0, 1], [1, 0, 1]], [[0, 0, 1], [0, 1, 1]]].forEach(([s, t]) => q.seg(v(...s), v(...t), "dado", "tracejo fino"));
  return v;
};

export default {
  "LEMA-2003": () => {
    const B = [0, 0], C = [10, 0], A = [5, 5];
    const P = [5, 5 * Math.tan(15 * G)];
    const Qc = encontro(C, polar(C, 1, 150), A, polar(A, 1, 285));
    const Rb = encontro(B, polar(B, 1, 30), A, polar(A, 1, 255));
    perto(dist(B, C), 10, "hipotenusa");
    perto(angulo(B, A, C), 90, "ângulo reto");
    perto(angulo(C, B, P), 15, "trissetriz em B");
    perto(angulo(B, A, Rb), 30, "trissetriz em A");
    for (const [u, v] of [[P, Qc], [Qc, Rb], [Rb, P]]) perto(dist(u, v), 10 - 5 * sqrt(3), "lado de Morley");
    const q = quadro([0, 10, 0, 5]);
    q.poli([A, B, C]);
    q.reto(B, A, C);
    for (const [v, p] of [[B, P], [B, Rb], [C, P], [C, Qc], [A, Qc], [A, Rb]]) q.seg(v, p, "dado", "fino");
    q.poli([P, Qc, Rb], "pede");
    q.cota(B, C, "10", A);
    q.txt([8.4, 3.6], "lado = ?", "m", "pergunta", 8);
    q.txt([8.4, 3.6], "10 − 5√3", "m", "sol", 8);
    return q.pronta("Triângulo retângulo isósceles de hipotenusa 10 com as trissetrizes dos ângulos formando um pequeno triângulo equilátero.");
  },
  "LEMA-2004": () => {
    const O = [0, 0], A = [1, 0], B = [0, 1], C = [1, 1], A1 = [3, 0], B1 = [0, 2], C1 = [4, 4];
    const X = encontro(A, B, A1, B1), Y = encontro(B, C, B1, C1), Z = encontro(C, A, C1, A1);
    for (const [p, nome] of [[X, "AB"], [Y, "BC"], [Z, "CA"]]) perto(p[1], -3 * p[0] - 5, "eixo " + nome);
    const q = quadro([-3.6, 4.4, -0.8, 4.6], { borda: 24 });
    q.eixos([-3.4, 4.2], [-0.7, 4.5]);
    q.seg(O, C1, "dado", "tracejo fino");
    q.poli([A, B, C]);
    q.poli([A1, B1, C1]);
    for (const p of [A, B, C, A1, B1, C1]) q.ponto(p);
    q.txt(A, "*A*", "b");
    q.txt(B, "*B*", "e", "dado", 0, 10);
    q.txt(C, "*C*", "bd", "dado", -2, -3);
    q.txt(A1, "*A*′", "b");
    q.txt(B1, "*B*′", "e", "dado", -3, 0);
    q.txt(C1, "*C*′", "d");
    q.txt(O, "*O*", "be");
    q.seg(B, X, "sol", "tracejo fino");
    q.seg(B1, X, "sol", "tracejo fino");
    q.seg(B, Y, "sol", "tracejo fino");
    q.seg(B1, Y, "sol", "tracejo fino");
    q.seg([-3.12, 4.36], [-1.55, -0.35], "sol", "grosso");
    q.ponto(X, "sol");
    q.ponto(Y, "sol");
    q.txt(X, "(−3, 4)", "cd", "sol", 0, -1);
    q.txt(Y, "(−2, 1)", "e", "sol", -2, -5);
    q.txt([-1.55, -0.35], "*y* = −3*x* − 5", "b", "sol", -20, -3);
    return q.pronta("No plano cartesiano, os triângulos ABC e A linha B linha C linha em perspectiva a partir da origem.");
  },
  "LEMA-2005": () => {
    const V = [[0, 0], [6, 0], [6, 4], [3, 2], [0, 4]];
    perto(area(V), 18, "área");
    const q = quadro([0, 6, 0, 4]);
    for (let x = 0; x <= 6; x++) q.seg([x, 0], [x, 4], "dado", "apoio fino");
    for (let y = 0; y <= 4; y++) q.seg([0, y], [6, y], "dado", "apoio fino");
    q.poli(V);
    for (let x = 0; x <= 6; x++) q.txt([x, 0], String(x), "b");
    for (let y = 1; y <= 4; y++) q.txt([0, y], String(y), "e");
    const dentro = (x, y) => y < 2 + (2 * Math.abs(x - 3)) / 3 - 1e-9;
    let bordo = 0, interior = 0;
    for (let x = 0; x <= 6; x++) for (let y = 0; y <= 4; y++) {
      const teto = 2 + (2 * Math.abs(x - 3)) / 3;
      if (x === 0 || x === 6 || y === 0 || Math.abs(y - teto) < 1e-9) { if (y <= teto + 1e-9) { bordo++; q.circ([x, y], 0.12, "sol"); } }
      else if (dentro(x, y)) { interior++; q.ponto([x, y], "sol"); }
    }
    perto(bordo, 16, "pontos no bordo");
    perto(interior, 11, "pontos no interior");
    return q.pronta("Pentágono côncavo no reticulado, com vértices (0, 0), (6, 0), (6, 4), (3, 2) e (0, 4), com os eixos numerados.");
  },
  "LEMA-2006": () => {
    const B = [0, 0], C = [7, 0], A = terceiro(B, C, 7, 7), O = circuncentro(A, B, C), R = dist(O, A);
    const P0 = terceiro(B, C, 3, 5), P = [P0[0], -P0[1]];
    perto(dist(P, B), 3, "PB");
    perto(dist(P, C), 5, "PC");
    perto(dist(O, P), R, "P no circuncírculo");
    perto(dist(P, A), 8, "PA");
    const q = quadro([O[0] - R, O[0] + R, O[1] - R, O[1] + R], { borda: 24 });
    q.circ(O, R, "dado", "apoio");
    q.poli([A, B, C]);
    q.linha([B, P, C]);
    q.seg(P, A, "pede");
    q.ponto(P);
    q.txt(A, "*A*", "c");
    q.txt(B, "*B*", "e");
    q.txt(C, "*C*", "d");
    q.txt(P, "*P*", "b", "dado", -4, -2);
    q.cota(A, B, "7", C);
    q.cota(B, P, "3", C, "dado", 22);
    q.cota(P, C, "5", B, "dado", 13);
    q.txt(meio(A, P, 0.4), "?", "d", "pergunta");
    q.txt(meio(A, P, 0.4), "8", "d", "sol");
    return q.pronta("Triângulo equilátero ABC de lado 7 inscrito num círculo, com P no arco BC, PB igual a 3 e PC igual a 5.");
  },
  "LEMA-2007": () => {
    const O = [0, 0], I = [4, 0], A = [-8, 0], B = [7, sqrt(15)], C = [7, -sqrt(15)];
    for (const p of [A, B, C]) perto(dist(O, p), 8, "vértice no círculo maior");
    for (const [u, v] of [[A, B], [B, C], [C, A]]) perto(dist(I, pe(I, u, v)), 3, "lado tangente ao círculo menor");
    perto(dist(B, C), 2 * sqrt(15), "BC");
    const q = quadro([-8, 8, -8, 8], { borda: 18 });
    q.circ(O, 8, "dado", "apoio");
    q.circ(I, 3, "dado", "apoio");
    q.poli([A, B, C]);
    q.seg(B, C, "pede");
    q.ponto(O);
    q.ponto(I);
    q.txt(O, "*O*", "b");
    q.txt(I, "*I*", "b");
    q.txt(A, "*A*", "e");
    q.txt(B, "*B*", "cd");
    q.txt(C, "*C*", "bd");
    q.txt([7, 2.7], "?", "e", "pergunta", 3);
    q.seg(A, I, "sol", "tracejo");
    q.seg(I, pe(I, A, B), "sol");
    q.reto(A, pe(I, A, B), I, "sol");
    q.txt(meio(I, pe(I, A, B)), "3", "d", "sol", -4, -2);
    q.txt(meio(A, I, 0.54), "12", "b", "sol", 0, -3);
    q.txt([8, 0], "2√{15}", "d", "sol", -6);
    return q.pronta("Triângulo ABC inscrito num círculo de raio 8 e circunscrito a um círculo de raio 3 com centro a 4 do primeiro.");
  },
  "LEMA-2008": () => {
    const h1 = 4 * sin(80 * G), h2 = 1.5 * h1, s2 = h1 / 10;
    const A = [2.5, h1 + h2], d1 = [cos(80 * G), -sin(80 * G)], d2 = [sqrt(1 - s2 * s2), -s2];
    const B = mais(A, vezes(d1, 4)), C = mais(B, vezes(d1, 6));
    const A1 = [7, h1 + h2], B1 = mais(A1, vezes(d2, 10)), C1 = mais(B1, vezes(d2, 15));
    perto(B[1], B1[1], "B e B' na mesma paralela");
    perto(C[1], C1[1], "C e C' na mesma paralela");
    perto(C[1], 0, "terceira paralela");
    perto(dist(A, B), 4, "AB");
    perto(dist(B, C), 6, "BC");
    perto(dist(A1, B1), 10, "A'B'");
    perto(dist(B1, C1), 15, "B'C'");
    const q = quadro([0, 31, -1.5, A[1] + 1.5], { borda: 20 });
    for (const y of [A[1], B[1], 0]) q.seg([0, y], [31.5, y], "dado", "apoio");
    q.seg(meio(A, C, -0.12), meio(A, C, 1.12));
    q.seg(meio(A1, C1, -0.06), meio(A1, C1, 1.06));
    q.seg(B1, C1, "pede");
    for (const p of [A, B, C, A1, B1, C1]) q.ponto(p);
    q.txt(A, "*A*", "ce");
    q.txt(B, "*B*", "ce");
    q.txt(C, "*C*", "ce", "dado", -3);
    q.txt(A1, "*A*′", "c", "dado", 6);
    q.txt(B1, "*B*′", "c", "dado", 6);
    q.txt(C1, "*C*′", "c", "dado", 6);
    q.txt(meio(A, B), "4", "d", "dado", -2);
    q.txt(meio(B, C), "6", "d", "dado", -2);
    q.cota(A1, B1, "10", [7, 0], "dado", 16);
    q.cota(B1, C1, "?", [7, -10], "pergunta", 16);
    q.cota(B1, C1, "15", [7, -10], "sol", 16);
    return q.pronta("Três retas paralelas cortadas por duas transversais, com segmentos 4 e 6 numa delas e 10 e um desconhecido na outra.");
  },
  "LEMA-2009": () => {
    const L = [2, 3, 4, 2, 3, 4];
    let lo = 2, hi = 20;
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (L.reduce((t, s) => t + 2 * Math.asin(s / (2 * m)), 0) > 2 * PI) lo = m; else hi = m; }
    const R = lo, O = [0, 0];
    // ordem A, F, B, D, C, E no sentido horário
    let t = 165;
    const [A, F, B, D, C, E] = L.map((s) => { const p = polar(O, R, t); t -= (2 * Math.asin(s / (2 * R))) / G; return p; });
    [[A, F, 2], [F, B, 3], [B, D, 4], [D, C, 2], [C, E, 3], [E, A, 4]].forEach(([u, v, s]) => perto(dist(u, v), s, "corda " + s));
    const X = encontro(A, D, B, E);
    perto(dist(X, encontro(A, D, C, F)) + 1, 1, "concorrência");
    const q = quadro([-R, R, -R, R], { borda: 24 });
    q.circ(O, R, "dado", "apoio");
    q.poli([A, F, B, D, C, E]);
    q.seg(E, A, "pede");
    q.seg(A, D, "dado", "fino");
    q.seg(B, E, "dado", "fino");
    q.seg(C, F, "dado", "fino");
    for (const [p, nome] of [[A, "*A*"], [F, "*F*"], [B, "*B*"], [D, "*D*"], [C, "*C*"], [E, "*E*"]]) {
      q.ponto(p);
      q.txt(vezes(p, 1 + 0.55 / R), nome, "m");
    }
    for (const [u, v, s] of [[A, F, "2"], [F, B, "3"], [B, D, "4"], [D, C, "2"], [C, E, "3"]]) q.cota(u, v, s, vezes(meio(u, v), 2), "dado", 14);
    q.cota(E, A, "?", vezes(meio(E, A), 2), "pergunta", 14);
    q.cota(E, A, "4", vezes(meio(E, A), 2), "sol", 14);
    return q.pronta("Hexágono AFBDCE inscrito num círculo, com lados 2, 3, 4, 2, 3 e um desconhecido, e as cordas AD, BE e CF passando por um mesmo ponto.");
  },
  "LEMA-2012": () => {
    const C = [0, 0], B = [4, 0], A = [0, 3];
    const w = Math.atan(12 / 25) / G;
    // ponto de Brocard: ângulo PAB = PBC = PCA = w
    const P = encontro(B, polar(B, 1, 180 - w), C, polar(C, 1, 90 - w));
    const trio = [angulo(P, A, B), angulo(P, B, C), angulo(P, C, A)];
    trio.forEach((v) => perto(v, w, "ângulo de Brocard"));
    perto(1 / Math.tan(trio[0] * G), 25 / 12, "cotangente");
    const q = quadro([0, 4, 0, 3]);
    q.poli([A, B, C]);
    q.reto(A, C, B);
    q.seg(A, P, "dado", "fino");
    q.seg(B, P, "dado", "fino");
    q.seg(C, P, "dado", "fino");
    q.ponto(P);
    q.ang(P, A, B, "*ω*", "pede", 30);
    q.ang(P, B, C, "*ω*", "pede", 44);
    q.ang(P, C, A, "*ω*", "pede", 30);
    q.cota(C, B, "4", A);
    q.cota(C, A, "3", B);
    q.cota(A, B, "5", C);
    q.txt([2.75, 2.45], "cot *ω* = ?", "m", "pergunta");
    q.txt([2.75, 2.45], "cot *ω* = 25/12", "m", "sol");
    return q.pronta("Triângulo de lados 3, 4 e 5 com um ponto interno ligado aos vértices formando três ângulos iguais a ômega.");
  },
  "LEMA-2013": () => {
    const C = [0, 0], B = [3, 0], A = [0, 4], P = [1.3, 1.3], K = [0.96, 0.72];
    const d = (p) => [[B, C], [C, A], [A, B]].map(([u, v]) => dist(p, pe(p, u, v)));
    const [x, y, z] = d(K);
    perto(x * x + y * y + z * z, 72 / 25, "mínimo");
    perto(x / 3, z / 5, "proporcional aos lados");
    perto(y / 4, z / 5, "proporcional aos lados");
    const q = quadro([0, 3, 0, 4]);
    q.poli([A, B, C]);
    q.reto(A, C, B);
    q.cota(C, B, "3", A);
    q.cota(C, A, "4", B);
    q.cota(A, B, "5", C);
    const pes = (p) => [pe(p, B, C), pe(p, C, A), pe(p, A, B)];
    const [px, py, pz] = pes(P);
    for (const f of [px, py, pz]) q.seg(P, f, "pergunta");
    q.ponto(P, "pergunta");
    q.txt(meio(P, px, 0.55), "*x*", "d", "pergunta", -3);
    q.txt(meio(P, py, 0.6), "*y*", "c", "pergunta");
    q.txt(meio(P, pz, 0.45), "*z*", "bd", "pergunta", -4, -2);
    const [kx, ky, kz] = pes(K);
    for (const f of [kx, ky, kz]) q.seg(K, f, "sol");
    q.ponto(K, "sol");
    q.txt(K, "*K*", "be", "sol", 4, -2);
    q.txt(meio(K, kx, 0.5), "0,72", "d", "sol", -4);
    q.txt(meio(K, ky, 0.55), "0,96", "c", "sol", 0, 1);
    q.txt(meio(K, kz, 0.6), "1,2", "bd", "sol", -5, -3);
    return q.pronta("Triângulo de lados 3, 4 e 5 com um ponto interno e suas distâncias x, y e z aos três lados.");
  },
  "LEMA-2015": () => {
    const A = [0, 3], B = [-1, 0], C = [5, 0], O = [2, 2 / 3], H = [0, 5 / 3];
    const F = ([x, y]) => 12 * x * x - 12 * y * y + 57 * x * y - 48 * x + 56 * y - 60;
    for (const p of [A, B, C, O, H]) perto(F(p) + 1, 1, "ponto na hipérbole");
    for (const p of [A, B, C]) perto(dist(O, p), sqrt(85) / 3, "circuncentro");
    const jan = [-3.5, 6, -2.5, 4.5];
    const q = quadro(jan);
    q.eixos([-3.5, 6], [-2.5, 4.5]);
    q.poli([A, B, C]);
    for (const p of [A, B, C, O]) q.ponto(p);
    q.txt(A, "*A*(0, 3)", "ce");
    q.txt(B, "*B*", "be", "dado", 2);
    q.txt(C, "*C*(5, 0)", "b", "dado", 0, 2);
    q.txt(O, "*O*", "cd");
    // y em função de x, um ramo de cada lado das retas verticais tangentes
    const disc = (x) => 3825 * x * x + 4080 * x + 256;
    const y = (x, s) => (57 * x + 56 + s * sqrt(Math.max(0, disc(x)))) / 24;
    const r = [(-4080 - sqrt(4080 ** 2 - 4 * 3825 * 256)) / 7650, (-4080 + sqrt(4080 ** 2 - 4 * 3825 * 256)) / 7650];
    for (const [x0, sinal] of [[r[0], -1], [r[1], 1]]) {
      const ramo = (s) => Array.from({ length: 401 }, (_, i) => { const x = x0 + sinal * 9 * (i / 400) ** 2; return [x, y(x, s)]; });
      const curva = [...ramo(1).reverse(), ...ramo(-1)];
      curva.forEach((p) => perto(F(p) / 1000 + 1, 1, "curva"));
      for (const t of trechos(curva, ([a, b]) => a >= jan[0] && a <= jan[1] && b >= jan[2] && b <= jan[3])) if (t.t) q.linha(t.ps.slice(1), "sol");
    }
    q.ponto(H, "sol");
    q.txt(H, "*H*", "d", "sol", 2, -5);
    return q.pronta("Triângulo de vértices A (0, 3), B (−1, 0) e C (5, 0) com o circuncentro O marcado.");
  },
  "LEMA-2016": () => {
    const C = [0, 0], B = [3, 0], A = [0, 4];
    const D = [5.6, 0], E = [11.6, 0], F = terceiro(D, E, 5, 5);
    perto(dist(B, C), 3, "a"); perto(dist(C, A), 4, "b"); perto(dist(A, B), 5, "c");
    perto(dist(E, F), 5, "a'"); perto(dist(D, F), 5, "b'"); perto(dist(D, E), 6, "c'");
    const [a2, b2, c2] = [dist(E, F) ** 2, dist(D, F) ** 2, dist(D, E) ** 2];
    perto(9 * (b2 + c2 - a2) + 16 * (c2 + a2 - b2) + 25 * (a2 + b2 - c2), 1250, "membro esquerdo");
    perto(16 * area([A, B, C]) * area([D, E, F]), 1152, "membro direito");
    const q = quadro([-0.7, 11.8, -1.6, 4.6], { borda: 22 });
    q.poli([A, B, C]);
    q.poli([D, E, F]);
    q.reto(A, C, B);
    q.cota(C, B, "3", A);
    q.cota(C, A, "4", B);
    q.cota(A, B, "5", C);
    q.cota(D, E, "6", F);
    q.cota(D, F, "5", E);
    q.cota(E, F, "5", D);
    q.txt([1, 1], "6", "m", "sol");
    q.txt([8.6, 1.2], "12", "m", "sol");
    q.txt([5.6, -1.6], "1250 ≥ 1152", "m", "sol");
    return q.pronta("Dois triângulos lado a lado, um de lados 3, 4 e 5 e outro de lados 5, 5 e 6.");
  },
  "LEMA-2017": () => {
    const O = [0, 0], d = sqrt(16 - 8), I = [d, 0];
    perto(dist(O, I) ** 2, 4 * 4 - 2 * 4 * 1, "Euler");
    // triângulo de Poncelet com um vértice no ângulo t
    const triangulo = (t) => {
      const A = polar(O, 4, t), ai = dist(A, I), meia = Math.asin(1 / ai) / G, dir = atan2(I[1] - A[1], I[0] - A[0]) / G;
      const outro = (g) => { const u = polar([0, 0], 1, g), k = -2 * (A[0] * u[0] + A[1] * u[1]); return mais(A, vezes(u, k)); };
      const T = [A, outro(dir + meia), outro(dir - meia)];
      perto(dist(I, pe(I, T[1], T[2])), 1, "lado tangente");
      for (const p of T) perto(dist(O, p), 4, "vértice");
      return T;
    };
    const semi = (T) => (dist(T[0], T[1]) + dist(T[1], T[2]) + dist(T[2], T[0])) / 2;
    const geral = triangulo(115), maior = triangulo(180);
    perto(semi(maior) ** 2, 71 + 8 * sqrt(2), "s² máximo");
    assert(semi(geral) < semi(maior));
    const q = quadro([-4, 8.4, -4, 4], { borda: 18 });
    q.circ(O, 4);
    q.circ(I, 1);
    q.poli(geral, "pergunta", "fino");
    q.ponto(O);
    q.ponto(I);
    const Rf = polar(O, 4, 250), rf = polar(I, 1, 270);
    q.seg(O, Rf, "dado", "tracejo fino");
    q.seg(I, rf, "dado", "tracejo fino");
    q.txt(meio(O, Rf, 0.55), "4", "e", "dado", 4);
    q.txt(meio(I, rf, 0.5), "1", "d", "dado", -5);
    q.poli(maior, "sol");
    q.txt([6.3, 0], "*s*² = 71 + 8√2", "m", "sol");
    q.txt([6.3, 0], "*s*² = ?", "m", "pergunta");
    return q.pronta("Círculo circunscrito de raio 4 e círculo inscrito de raio 1 com um triângulo entre eles.");
  },
  "LEMA-2018": () => {
    const B = [0, 0], C = [14, 0], A = terceiro(B, C, 13, 15);
    const O = circuncentro(A, B, C), I = incentro(A, B, C), R = dist(O, A);
    perto(dist(A, B), 13, "AB"); perto(dist(A, C), 15, "AC");
    perto(R, 65 / 8, "R");
    perto(dist(I, pe(I, B, C)), 4, "r");
    perto(((13 + 14 + 15) / 2) ** 2, 441, "s²");
    const q = quadro([O[0] - R, O[0] + R, O[1] - R, O[1] + R], { borda: 20 });
    q.circ(O, R, "dado", "apoio");
    q.poli([A, B, C]);
    q.circ(I, 4, "dado", "apoio");
    const T = pe(I, B, C), S = polar(O, R, 0);
    q.seg(I, T);
    q.seg(O, S, "dado", "tracejo");
    q.ponto(I);
    q.ponto(O);
    q.txt(meio(I, T, 0.45), "4", "e", "dado", 4);
    q.txt(meio(O, S, 0.76), "65/8", "c", "dado", 2);
    q.cota(B, C, "14", A, "dado", 13, 0.3);
    q.cota(A, B, "13", C);
    q.cota(A, C, "15", B);
    q.txt([O[0], O[1] - R], "*s* = 21", "c", "sol", 0, -5);
    return q.pronta("Triângulo de lados 13, 14 e 15 com o círculo inscrito de raio 4 e o círculo circunscrito de raio 65 sobre 8.");
  },
  "LEMA-2020": () => {
    const R = 3, V = vista(0, 22);
    const N = [0, 0, 1], P = [cos(30 * G), -sin(30 * G), 0], Q = [cos(30 * G), sin(30 * G), 0];
    perto(entre(P, Q), 60, "longitude");
    perto(entre(N, P), 90, "polo ao equador");
    const E = (angEsf(P, N, Q) + angEsf(N, P, Q) + angEsf(N, Q, P) - 180) * G;
    perto(E * R * R, 3 * PI, "área");
    const lados = [geodesica(N, P, R), geodesica(P, Q, R), geodesica(Q, N, R)];
    const q = quadro([-3.3, 3.3, -3.2, 3.2], { borda: 14 });
    q.regiao(lados.flat().map(V.f));
    q.circ([0, 0], R, "dado", "apoio");
    for (const t of trechos(equador(R), (p) => V.z(p) >= 0)) q.linha(t.ps.map(V.f), "dado", t.t ? "apoio" : "apoio tracejo");
    lados.forEach((l) => q.linha(l.map(V.f)));
    const o = [0, 0], p = V.f(esc(P, R)), m = V.f(esc(Q, R)), n = V.f(esc(N, R));
    q.seg(o, p, "dado", "tracejo fino");
    q.seg(o, m, "dado", "tracejo fino");
    q.ang(p, o, m, "", "dado", 12);
    q.txt(o, "60°", "b", "dado", 0, 9);
    q.ponto(o);
    q.ponto(n);
    q.ponto(p);
    q.ponto(m);
    q.txt(n, "*N*", "c");
    q.seg(o, V.f([0, -R, 0]), "dado", "tracejo fino");
    q.txt(V.f([0, -R * 0.55, 0]), "3", "c");
    q.txt(V.f(esc(uni([1, 0, 0.75]), R)), "*A* = ?", "m", "pergunta");
    q.txt(V.f(esc(uni([1, 0, 0.75]), R)), "3π", "m", "sol");
    q.txt(p, "90°", "be", "sol", 8, -1);
    q.txt(m, "90°", "bd", "sol", -8, -1);
    return q.pronta("Esfera de raio 3 com um triângulo de vértices no polo norte e em dois pontos do equador separados por 60 graus.");
  },
  "LEMA-2021": () => {
    const gira = ([x, y]) => [-y, x];
    const A = [0, 0], B = gira([7, 0]), V = gira(terceiro([0, 0], [7, 0], 5, 8));
    perto(dist(A, B), 7, "AB"); perto(dist(V, A), 5, "VA"); perto(dist(V, B), 8, "VB");
    const I = incentro(V, A, B), r = dist(I, pe(I, A, B));
    // ex-incentro oposto a V
    const [a, b, c] = [7, 8, 5];
    const J = [(-a * V[0] + b * A[0] + c * B[0]) / (-a + b + c), (-a * V[1] + b * A[1] + c * B[1]) / (-a + b + c)];
    const rj = dist(J, pe(J, A, B));
    perto(dist(J, pe(J, V, A)), rj, "ex-círculo tangente a VA");
    perto(dist(J, pe(J, V, B)), rj, "ex-círculo tangente a VB");
    const F1 = pe(I, A, B), F2 = pe(J, A, B);
    perto(dist(F1, F2), 3, "distância focal");
    const fim = (u, k) => meio(V, u, k);
    const ka = (dist(V, pe(J, V, A)) + 1.2) / 5, kb = (dist(V, pe(J, V, B)) + 1.2) / 8;
    const Ea = fim(A, ka), Eb = fim(B, kb);
    const xs = [V[0], J[0] + rj], ys = [J[1] - rj, J[1] + rj, Ea[1], Eb[1], V[1]];
    const q = quadro([xs[0], xs[1], Math.min(...ys), Math.max(...ys)], { borda: 28 });
    q.seg(V, Ea, "dado", "apoio");
    q.seg(V, Eb, "dado", "apoio");
    q.poli([V, A, B]);
    q.seg(A, B, "dado", "grosso");
    for (const p of [V, A, B]) q.ponto(p);
    q.txt(V, "*V*", "e");
    q.txt(A, "*A*", "bd", "dado", -5, 1);
    q.txt(B, "*B*", "c", "dado", -3, -3);
    q.cota(V, A, "5", B, "dado", 13);
    q.cota(V, B, "8", A, "dado", 13);
    q.cota(A, B, "7", V, "dado", 12, 0.5);
    q.circ(I, r, "sol");
    q.circ(J, rj, "sol");
    q.ponto(F1, "sol");
    q.ponto(F2, "sol");
    q.txt(meio(F1, F2, 0.72), "3", "e", "sol", 3);
    return q.pronta("Seção do cone: triângulo VAB com VA igual a 5, VB igual a 8 e o eixo maior AB da elipse igual a 7.");
  },
  "LEMA-2022": () => {
    const [aa, bb, cc] = [80, 70, 60].map((v) => v * G);
    const lado = (x, y, z) => acos((cos(x) + cos(y) * cos(z)) / (sin(y) * sin(z)));
    const b = lado(bb, aa, cc), c = lado(cc, aa, bb);
    // A no alto, B e C abaixo
    const A = [1, 0, 0];
    const dir = (t) => [0, cos(t), sin(t)];
    const B = soma(esc(A, cos(c)), esc(dir(90 * G + aa / 2), sin(c))), C = soma(esc(A, cos(b)), esc(dir(90 * G - aa / 2), sin(b)));
    const A0 = [...A];
    // gira para que AB e AC abram para baixo
    const base = (u) => [u[0], -u[1], -u[2]];
    const [a1, b1, c1] = [A0, B, C].map(base);
    perto(angEsf(b1, a1, c1), 80, "A"); perto(angEsf(a1, b1, c1), 70, "B"); perto(angEsf(a1, c1, b1), 60, "C");
    perto((angEsf(b1, a1, c1) + angEsf(a1, b1, c1) + angEsf(a1, c1, b1) - 180) * G * 36, 6 * PI, "área");
    const { q, V, P, lados } = esferico(6, a1, b1, c1);
    ["80°", "70°", "60°"].forEach((t, i) => { const [u, v, w] = dentroDe(P, i, lados, V, 6); q.ang(u, v, w, t, "dado", 18); });
    const o = [0, 0], borda = polar(o, 6, 0);
    q.ponto(o);
    q.seg(o, borda, "dado", "tracejo fino");
    q.txt([5, 0], "6", "c");
    q.txt([0, -4.6], "*A* = ?", "m", "pergunta");
    q.txt([0, -4.6], "*A* = 6π", "m", "sol");
    return q.pronta("Esfera de raio 6 com um triângulo esférico de ângulos 80, 70 e 60 graus.");
  },
  "LEMA-2023": () => {
    const A = [0, 0, 1], B = [1, 0, 0], C = [0, 1, 0];
    for (const [u, v] of [[A, B], [B, C], [C, A]]) perto(entre(u, v) * G, PI / 2, "lado");
    const E = (angEsf(B, A, C) + angEsf(A, B, C) + angEsf(A, C, B) - 180) * G;
    perto(Math.tan(E / 4), sqrt(2) - 1, "tan E/4");
    const V = vista(45, 28);
    const lados = [geodesica(B, C, 1), geodesica(C, A, 1), geodesica(A, B, 1)];
    const q = quadro([-1.1, 1.1, -1.08, 1.08], { borda: 14 });
    q.regiao([...lados[2], ...lados[0], ...lados[1]].map(V.f));
    q.circ([0, 0], 1, "dado", "apoio");
    for (const t of trechos(equador(1), (p) => V.z(p) >= 0)) q.linha(t.ps.map(V.f), "dado", t.t ? "apoio" : "apoio tracejo");
    lados.forEach((l) => q.linha(l.map(V.f)));
    const o = [0, 0];
    q.ponto(o);
    for (const u of [A, B, C]) { q.ponto(V.f(u)); q.seg(o, V.f(u), "dado", "tracejo fino"); }
    const meioArco = (u, v, t = 0.5) => V.f(uni(soma(esc(u, 1 - t), esc(v, t))));
    q.txt(meioArco(A, B, 0.3), "*π*/2", "e", "dado", -2);
    q.txt(meioArco(A, C, 0.3), "*π*/2", "d", "dado", 2);
    q.txt(meioArco(B, C), "*π*/2", "b", "dado", 0, 2);
    q.txt([0, -0.27], "*E* = *π*/2", "m", "sol");
    return q.pronta("Esfera de raio 1 com um triângulo esférico cujos três lados medem pi sobre 2.");
  },
  "LEMA-2024": () => {
    const C = [1, 0, 0], a = 90 * G, b = 60 * G;
    const dir = (t) => [0, cos(t), sin(t)];
    // no vértice C, ângulo de 60° entre os lados CB e CA
    const t0 = -100 * G;
    const B = soma(esc(C, cos(a)), esc(dir(t0), sin(a))), A = soma(esc(C, cos(b)), esc(dir(t0 + 60 * G), sin(b)));
    perto(entre(B, C), 90, "a"); perto(entre(A, C), 60, "b"); perto(angEsf(A, C, B), 60, "C");
    perto(Math.tan(((angEsf(B, A, C) + angEsf(A, B, C)) / 2) * G), 3 + 2 * sqrt(3), "resposta");
    const { q, V, P, lados } = esferico(1, A, B, C);
    const [u, v, w] = dentroDe(P, 2, lados, V, 6);
    q.ang(u, v, w, "60°", "dado", 20);
    ["*A*", "*B*", "*C*"].forEach((t, i) => {
      const p = P[i], g = P.reduce((s, x) => mais(s, vezes(x, 1 / 3)), [0, 0]);
      q.ponto(p);
      q.txt(mais(p, vezes(menos(p, g), 0.13 / dist(p, g))), t, "m");
    });
    const g = P.reduce((s, x) => mais(s, vezes(x, 1 / 3)), [0, 0]);
    const fora = (l, t, c = "dado") => { const m = V.f(l[20]); q.txt(mais(m, vezes(menos(m, g), 0.15 / dist(m, g))), t, "m", c); };
    fora(lados[0], "90°");
    fora(lados[1], "60°");
    return q.pronta("Esfera com um triângulo esférico de lados a igual a 90 graus, b igual a 60 graus e ângulo C de 60 graus.");
  },
  "LEMA-2025": () => {
    const C = [1, 0, 0], a = 60 * G;
    const dir = (t) => [0, cos(t), sin(t)];
    const B = soma(esc(C, cos(a)), esc(dir(45 * G), sin(a))), A = soma(esc(C, cos(a)), esc(dir(135 * G), sin(a)));
    perto(entre(B, C), 60, "a"); perto(entre(A, C), 60, "b"); perto(angEsf(A, C, B), 90, "C");
    perto(cos(entre(A, B) * G), 1 / 4, "cos c");
    perto(sin(((angEsf(B, A, C) + angEsf(A, B, C)) / 2) * G), (2 * sqrt(5)) / 5, "resposta");
    const { q, V, P, lados } = esferico(1, A, B, C);
    const [u, v, w] = dentroDe(P, 2, lados, V, 9);
    q.reto(u, v, w);
    const g = P.reduce((s, x) => mais(s, vezes(x, 1 / 3)), [0, 0]);
    ["*A*", "*B*", "*C*"].forEach((t, i) => { const p = P[i]; q.ponto(p); q.txt(mais(p, vezes(menos(p, g), 0.13 / dist(p, g))), t, "m"); });
    const fora = (l, t, c = "dado", k = 0.16) => { const m = V.f(l[20]); q.txt(mais(m, vezes(menos(m, g), k / dist(m, g))), t, "m", c); };
    fora(lados[0], "60°");
    fora(lados[1], "60°");
    fora(lados[2], "*c*");
    return q.pronta("Esfera com um triângulo esférico de lados a e b iguais a 60 graus e ângulo C reto.");
  },
  "LEMA-2026": () => {
    const C = [0, 0], B = [3, 0], A = [0, 4], P = [1, 1];
    const X = pe(P, B, C), Y = pe(P, C, A), Z = pe(P, A, B);
    perto(dist(P, X), 1, "x"); perto(dist(P, Y), 1, "y"); perto(dist(P, Z), 1, "z");
    const q = quadro([0, 3, 0, 4]);
    q.poli([A, B, C]);
    for (const [f, v] of [[X, B], [Y, A]]) { q.seg(P, f); q.reto(P, f, v); }
    q.seg(P, Z, "pede");
    q.reto(P, Z, A, "pede");
    q.ponto(P);
    q.txt(A, "*A*", "e");
    q.txt(B, "*B*", "bd", "dado", -2, -2);
    q.txt(C, "*C*", "be", "dado", 2, -2);
    q.txt(P, "*P*", "be", "dado", 1, 0);
    q.txt(meio(P, X), "1", "d", "dado", -4);
    q.txt(meio(P, Y), "1", "c", "dado", 0, 1);
    q.txt(meio(P, Z), "*z*", "bd", "pergunta", -4, -5);
    q.txt(meio(P, Z), "1", "bd", "sol", -4, -5);
    q.cota(C, B, "3", A);
    q.cota(C, A, "4", B);
    q.cota(A, B, "5", C);
    return q.pronta("Triângulo retângulo ABC de catetos 3 e 4 com o ponto P a distância 1 dos dois catetos e a distância z da hipotenusa.");
  },
  "LEMA-2321": () => {
    perto(norma([6, 2, 3]), 7, "diagonal");
    const q = quadro([0, cav([6, 2, 3])[0], 0, cav([6, 2, 3])[1]], { borda: 54 });
    const v = caixa(q, 6, 2, 3);
    q.seg(v(0, 0, 0), v(1, 1, 1), "pede");
    q.ponto(v(0, 0, 0), "pede");
    q.ponto(v(1, 1, 1), "pede");
    q.txt(meio(v(0, 0, 0), v(1, 0, 0)), "6 dm", "b");
    q.txt(meio(v(0, 0, 0), v(0, 1, 0)), "2 dm", "e");
    q.txt(meio(v(1, 0, 0), v(1, 0, 1)), "3 dm", "bd", "dado", -2, -4);
    q.txt(meio(v(0, 0, 0), v(1, 1, 1), 0.45), "*d* = ?", "ce", "pergunta", 2);
    q.txt(meio(v(0, 0, 0), v(1, 1, 1), 0.45), "7 dm", "ce", "sol", 2);
    return q.pronta("Paralelepípedo reto de arestas 2, 3 e 6 decímetros com uma diagonal interna.");
  },
  "LEMA-2324": () => {
    perto(norma([5, 5, 5]), 5 * sqrt(3), "diagonal");
    const q = quadro([0, cav([5, 5, 5])[0], 0, cav([5, 5, 5])[1]]);
    const v = caixa(q, 5, 5, 5);
    q.seg(v(0, 0, 0), v(1, 1, 1), "pede");
    q.ponto(v(0, 0, 0), "pede");
    q.ponto(v(1, 1, 1), "pede");
    q.txt(meio(v(0, 0, 0), v(1, 0, 0)), "5 cm", "b");
    q.txt(meio(v(0, 0, 0), v(1, 1, 1), 0.6), "*d* = ?", "ce", "pergunta", 2);
    q.txt(meio(v(0, 0, 0), v(1, 1, 1), 0.6), "5√3 cm", "ce", "sol", 2);
    return q.pronta("Cubo de aresta 5 centímetros com uma diagonal interna.");
  },
  "LEMA-2341": () => {
    const O = [0, 0], R = 5, r = 2;
    const M = polar(O, R, 0), E = polar(M, r, 90 + 0), T = polar(O, R, 140), U = polar(O, R + r, 0);
    perto(dist(O, M), 5, "raio central");
    perto(dist(M, U), 2, "raio do tubo");
    perto(4 * PI * PI * dist(O, M) * dist(M, U), 40 * PI * PI, "área");
    const q = quadro([-7, 7, -7, 7], { borda: 16 });
    q.circ(O, R + r);
    q.circ(O, R - r);
    q.circ(O, R, "dado", "tracejo fino");
    q.ponto(O);
    q.seg(O, T);
    q.seg(M, U);
    q.ponto(M);
    q.txt(meio(O, T, 0.35), "5 dm", "cd", "dado", -4);
    q.txt(meio(M, U), "2", "c", "dado", 0, 2);
    q.txt([0, -1.6], "área = ?", "m", "pergunta");
    q.txt([0, -1.6], "40π² dm²", "m", "sol");
    return q.pronta("Boia vista de cima: o centro do tubo descreve um círculo de raio 5 decímetros e o tubo tem raio 2 decímetros.");
  },
  "LEMA-2343": () => {
    const h = 6 * sqrt(2 / 3), rb = 6 / sqrt(3);
    const P = [0, 120, 240].map((t) => [rb * cos(t * G), rb * sin(t * G), 0]), T = [0, 0, h];
    const todos = [...P, T];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) perto(norma(dif(todos[i], todos[j])), 6, "aresta");
    perto(4 * norma(vet(dif(P[1], P[0]), dif(T, P[0]))) / 2, 36 * sqrt(3), "área total");
    const V = vista(20, 16), p = P.map(V.f), t = V.f(T);
    const xs = [...p, t].map((u) => u[0]), ys = [...p, t].map((u) => u[1]);
    const q = quadro([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]);
    // a aresta entre os vértices 1 e 2 fica atrás
    q.regiao([p[0], p[1], t]);
    q.seg(p[1], p[2], "dado", "tracejo");
    q.linha([p[2], p[0], p[1]]);
    for (const u of p) q.seg(u, t);
    q.cota(p[2], p[0], "6", t);
    q.cota(p[0], p[1], "6", t);
    q.txt([(p[0][0] + p[1][0] + t[0]) / 3, (p[0][1] + p[1][1] + t[1]) / 3], "9√3", "m", "sol");
    return q.pronta("Tetraedro regular de aresta 6.");
  },
  "LEMA-2349": () => {
    const A = [0, 0], B = [70, 0], C = [70, 70], D = [0, 70];
    perto(dist(A, C), 70 * sqrt(2), "diagonal");
    const q = quadro([0, 70, 0, 70]);
    q.poli([A, B, C, D]);
    q.reto(A, B, C);
    q.seg(A, C, "pede");
    q.ponto(A, "pede");
    q.ponto(C, "pede");
    q.cota(A, B, "70 m", C);
    q.cota(B, C, "70 m", A);
    q.txt(meio(A, C), "?", "ce", "pergunta");
    q.txt(meio(A, C), "70√2 m", "ce", "sol");
    return q.pronta("Praça quadrada de lado 70 metros com o trajeto em linha reta entre cantos opostos.");
  },
  "LEMA-2350": () => {
    const V = [[0, 0], [3.5, 0], [3.5, 3.5], [0, 3.5]];
    perto(area(V), 12.25, "área");
    perto(dist(V[0], V[1]), 3.5, "lado");
    const q = quadro([0, 3.5, 0, 3.5]);
    q.regiao(V);
    q.poli(V);
    q.reto(V[0], V[1], V[2]);
    q.cota(V[0], V[1], "3,5 m", V[2]);
    q.cota(V[1], V[2], "3,5 m", V[0]);
    q.txt([1.75, 1.75], "*A* = ?", "m", "pergunta");
    q.txt([1.75, 1.75], "12,25 m²", "m", "sol");
    return q.pronta("Piso quadrado de lado 3,5 metros.");
  },
};

export const semFigura = {
  "LEMA-2019": "curva fechada qualquer no espaço: não há forma dada, e desenhar a circunferência entregaria o caso extremo",
};
