import { quadro, perto, dist, angulo, area, meio, mais, menos, vezes, polar, pe, encontro } from "../desenho.mjs";

// Pontas da reta ax + by = c dentro da janela [x0, x1, y0, y1].
const reta = (a, b, c, [x0, x1, y0, y1]) => {
  const p = [];
  if (b) for (const x of [x0, x1]) { const y = (c - a * x) / b; if (y >= y0 - 1e-9 && y <= y1 + 1e-9) p.push([x, y]); }
  if (a) for (const y of [y0, y1]) { const x = (c - b * y) / a; if (x > x0 + 1e-9 && x < x1 - 1e-9) p.push([x, y]); }
  return p.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
};
const elipse = (a, b, t, o = [0, 0], giro = 0) => {
  const x = a * Math.cos(t), y = b * Math.sin(t), g = (giro * Math.PI) / 180;
  return [o[0] + x * Math.cos(g) - y * Math.sin(g), o[1] + x * Math.sin(g) + y * Math.cos(g)];
};
const volta = (f, t0 = 0, t1 = 2 * Math.PI, n = 120) => Array.from({ length: n + 1 }, (_, i) => f(t0 + ((t1 - t0) * i) / n));
// Perspectiva cavaleira: y para a direita, z para cima, x vindo para a frente.
const cav = ([x, y, z]) => [y - x * 0.35, z - x * 0.35];
const sub3 = (a, b) => a.map((v, i) => v - b[i]);
const vet3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const esc3 = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0);
const eixos3 = (q, [x, y, z]) => {
  for (const [p, t, lado] of [[[x, 0, 0], "*x*", "be"], [[0, y, 0], "*y*", "d"], [[0, 0, z], "*z*", "c"]]) {
    q.seg(cav([0, 0, 0]), cav(p), "dado", "apoio");
    q.txt(cav(p), t, lado);
  }
};

export default {
  "LEMA-1931": () => {
    const O = [0, 0, 0], A = [2, 1, 0], B = [0, 3, 1], C = [1, 0, 4];
    perto(Math.abs(esc3(vet3(A, B), C)) / 6, 25 / 6, "volume");
    const [o, a, b, c] = [O, A, B, C].map(cav);
    const q = quadro([-2, 4.2, -1.1, 4.8]);
    eixos3(q, [3.2, 4.2, 4.8]);
    q.regiao([a, b, c], "sol");
    q.seg(o, a); q.seg(o, b, "dado", "tracejo"); q.seg(o, c);
    q.linha([a, b, c, a]);
    q.txt(o, "*O*", "e", "dado", 0, -8);
    q.txt(a, "(2, 1, 0)", "b");
    q.txt(b, "(0, 3, 1)", "cd");
    q.txt(c, "(1, 0, 4)", "e", "dado", -4, -6);
    q.txt([2.7, 3.9], "*V* = ?", "m", "pergunta");
    q.txt([2.7, 3.9], "*V* = 25/6", "m", "sol");
    return q.pronta("Tetraedro em perspectiva com um vértice na origem e os outros três em (2, 1, 0), (0, 3, 1) e (1, 0, 4).");
  },
  "LEMA-1932": () => {
    const W = [-6.4, 6.4, -4.2, 4.6], O = [0, 0];
    const r = reta(3, -4, 0, [-3.4, 3.4, -3, 3]), s = reta(4, -3, 0, [-3, 3, -3.6, 3.6]), b = reta(1, -1, 0, [-3.8, 3.8, -3.8, 3.8]);
    perto(dist([2, 2], pe([2, 2], O, r[1])), dist([2, 2], pe([2, 2], O, s[1])), "bissetriz equidista");
    const q = quadro(W);
    q.eixos([-4.6, 4.8], [-3.2, 2.8]);
    q.seg(...r); q.seg(...s);
    q.txt(r[1], "3*x* − 4*y* = 0", "d", "dado", -4, 2);
    q.txt(s[1], "4*x* − 3*y* = 0", "c", "dado", 6, 0);
    q.seg(...b, "sol");
    q.txt(b[0], "*y* = *x*", "e", "sol", 0, 2);
    return q.pronta("As retas 3x menos 4y igual a zero e 4x menos 3y igual a zero, que se cruzam na origem.");
  },
  "LEMA-1933": () => {
    // x² + 2xy + 3y² = 6 → (x + y)² + 2y² = 6
    const c = volta((t) => { const y = Math.sqrt(3) * Math.sin(t); return [Math.sqrt(6) * Math.cos(t) - y, y]; });
    for (const [x, y] of c) perto(x * x + 2 * x * y + 3 * y * y, 6, "curva");
    const P = [1, 1], W = [-3.6, 4.4, -2.3, 2.6], t = reta(1, 2, 3, [-1.2, 4.2, -0.6, 2.1]);
    perto(P[0] + 2 * P[1], 3, "P na tangente");
    const d = dist(t[0], t[1]);
    perto(Math.min(...volta((s) => meio(t[0], t[1], s), -1, 2, 3000).map(([x, y]) => x * x + 2 * x * y + 3 * y * y - 6)) / d, 0, "reta toca a curva");
    const q = quadro(W);
    q.eixos([-3.6, 4.4], [-2.3, 2.6]);
    q.linha(c);
    q.ponto(P);
    q.txt(P, "(1, 1)", "cd", "dado", -2, -5);
    q.seg(...t, "sol");
    q.txt([2.9, 0.05], "*x* + 2*y* = 3", "c", "sol", 18, -14);
    return q.pronta("A curva x² mais 2xy mais 3y² igual a 6, uma oval inclinada, com o ponto (1, 1) marcado.");
  },
  "LEMA-1934": () => {
    const giro = (Math.atan(1 / 2) * 180) / Math.PI;
    const c = volta((t) => elipse(1, Math.sqrt(6), t, [0, 0], giro));
    for (const [x, y] of c) perto(5 * x * x + 4 * x * y + 2 * y * y, 6, "curva");
    const q = quadro([-5.6, 3.2, -2.7, 2.9], { borda: 26 });
    q.eixos([-2.8, 2.8], [-2.6, 2.6]);
    q.linha(c);
    q.txt([-5.6, 2.3], "5*x*² + 4*xy* + 2*y*² = 6", "d", "dado", -16, 0);
    const u = polar([0, 0], 2.6, giro), v = polar([0, 0], 2.8, giro + 90);
    q.seg(vezes(u, -1), u, "sol", "tracejo");
    q.seg(vezes(v, -0.93), v, "sol", "tracejo");
    q.txt(u, "*x′*", "d", "sol");
    q.txt(v, "*y′*", "d", "sol", -2, -2);
    q.txt([-5.6, 1.6], "6*x′*² + *y′*² = 6", "d", "sol", -16, 4);
    return q.pronta("Elipse inclinada de equação 5x² mais 4xy mais 2y² igual a 6, centrada na origem.");
  },
  "LEMA-1935": () => {
    const F1 = [-4, 0], F2 = [4, 0], P = [4, 9 / 5];
    perto(P[0] ** 2 / 25 + P[1] ** 2 / 9, 1, "P na elipse");
    perto(dist(P, F1) + dist(P, F2), 10, "foco");
    const n = [P[0] / 25, P[1] / 9], N = menos(P, n);
    perto(angulo(F1, P, N), angulo(F2, P, N), "reflexão");
    const q = quadro([-5.3, 5.6, -3.2, 3.4]);
    q.eixos([-5.4, 5.6], [-3.3, 3.4]);
    q.linha(volta((t) => elipse(5, 3, t)));
    q.seg(F1, P, "dado", "grosso");
    q.ponto(F1); q.ponto(P);
    q.txt(F1, "(−4, 0)", "b", "dado", 14, 2);
    q.txt(P, "(4, 9/5)", "cd", "dado", 0, -2);
    q.txt([0, -1.6], "*x* = ?", "m", "pergunta", -34, 0);
    q.seg(P, F2, "sol", "grosso");
    q.ponto(F2, "sol");
    q.txt(F2, "(4, 0)", "b", "sol", -14, 2);
    return q.pronta("Elipse com um raio que sai do foco (−4, 0) e atinge a curva no ponto (4, 9/5).");
  },
  "LEMA-1936": () => {
    const A = [1, 7], B = [0, 0], C = [4, 3], H = pe(A, B, C);
    perto(dist(A, H), 5, "altura");
    perto(dist(H, C), 0, "pé em C");
    const q = quadro([-1.5, 6, -0.9, 7.6]);
    q.eixos([-1.5, 6], [-0.9, 7.6]);
    q.poli([A, B, C]);
    q.txt(A, "*A*(1, 7)", "d", "dado", 0, -8);
    q.txt(B, "*B*", "be", "dado", 0, -2);
    q.txt(C, "*C*(4, 3)", "d", "dado", 2, 0);
    q.seg(A, H, "sol", "grosso");
    q.reto(A, H, B, "sol");
    q.txt([2.9, 5.6], "*h* = 5", "d", "sol");
    return q.pronta("Triângulo de vértices A(1, 7), B na origem e C(4, 3).");
  },
  "LEMA-1937": () => {
    const P = [[1, 1], [5, 2], [4, 6], [0, 4]];
    perto(area(P), 31 / 2, "área");
    const q = quadro([-1, 6.3, -0.5, 6.7]);
    q.eixos([-1, 6.3], [-0.5, 6.7]);
    q.regiao(P);
    q.poli(P);
    q.txt(P[0], "(1, 1)", "b");
    q.txt(P[1], "(5, 2)", "d");
    q.txt(P[2], "(4, 6)", "c");
    q.txt(P[3], "(0, 4)", "ce", "dado", -2, 0);
    q.txt([2.5, 3.2], "*S* = ?", "m", "pergunta");
    q.txt([2.5, 3.2], "*S* = 31/2", "m", "sol");
    return q.pronta("Quadrilátero de vértices (1, 1), (5, 2), (4, 6) e (0, 4).");
  },
  "LEMA-1940": () => {
    const O = [2, 0], P = [5, 4];
    perto(dist(O, P), 5, "P na circunferência");
    const t = reta(3, 4, 31, [1.8, 9, 1, 6]);
    perto(dist(O, pe(O, ...t)), 5, "tangente");
    const q = quadro([-4, 10, -5.6, 6.4]);
    q.eixos([-4, 9.6], [-5.6, 6.4]);
    q.circ(O, 5);
    q.ponto(O); q.ponto(P);
    q.txt(O, "(2, 0)", "b");
    q.txt(P, "(5, 4)", "cd", "dado", 2, -4);
    q.seg(O, P, "sol", "tracejo");
    q.reto(O, P, t[1], "sol");
    q.seg(...t, "sol");
    q.txt([7, 2.5], "3*x* + 4*y* = 31", "d", "sol", -2, -6);
    return q.pronta("Circunferência de centro (2, 0) e raio 5 com o ponto (5, 4) marcado sobre ela.");
  },
  "LEMA-1941": () => {
    const F1 = [-4, 0], F2 = [4, 0], y = 9 / 4, P = [Math.sqrt(16 - y * y), y];
    perto(P[0] ** 2 / 25 + P[1] ** 2 / 9, 1, "P na elipse");
    perto(angulo(F1, P, F2), 90, "ângulo");
    perto(area([F1, F2, P]), 9, "área");
    const q = quadro([-5.3, 5.5, -3.4, 3.6]);
    q.eixos([-5.4, 5.6], [-3.4, 3.6]);
    q.regiao([F1, F2, P]);
    q.linha(volta((t) => elipse(5, 3, t)));
    q.linha([F1, P, F2, F1]);
    q.reto(F1, P, F2);
    q.ponto(F1); q.ponto(F2); q.ponto(P);
    q.txt(F1, "*F*₁", "b");
    q.txt(F2, "*F*₂", "b");
    q.txt(P, "*P*", "cd");
    q.txt([1.2, 0.75], "*S* = ?", "m", "pergunta");
    q.txt([1.2, 0.75], "*S* = 9", "m", "sol");
    return q.pronta("Elipse com focos F1 e F2 e um ponto P dela ligado aos focos, formando ângulo reto em P.");
  },
  "LEMA-1942": () => {
    const A = [0, 0, 0], B = [2, 0, 0], C = [1, 3, 0], D = [1, 1, 4];
    const n = vet3(sub3(B, A), sub3(C, A));
    perto(Math.hypot(...n) / 2, 3, "área");
    perto(Math.abs(esc3(n, sub3(D, A))) / 6, 4, "volume");
    const [a, b, c, d] = [A, B, C, D].map(cav);
    const q = quadro([-2.2, 4.4, -1.3, 4.7]);
    eixos3(q, [3.3, 4.2, 4.6]);
    q.regiao([a, b, c]);
    q.linha([b, c, d, b]);
    for (const v of [b, c, d]) q.seg(a, v, "dado", "tracejo");
    q.txt(a, "*A*", "cd", "dado", 1, 1);
    q.txt(b, "*B*(2, 0, 0)", "e", "dado", -1, -2);
    q.txt(c, "*C*(1, 3, 0)", "bd", "dado", -4, -2);
    q.txt(d, "*D*(1, 1, 4)", "cd");
    q.txt([1.9, 3.1], "área *ABC* = ?", "d", "pergunta");
    q.txt([1.9, 2.4], "volume = ?", "d", "pergunta");
    q.txt([1.9, 3.1], "área *ABC* = 3", "d", "sol");
    q.txt([1.9, 2.4], "volume = 4", "d", "sol");
    return q.pronta("Tetraedro ABCD em perspectiva, com a base ABC no plano xy e o vértice D acima dela.");
  },
  "LEMA-1943": () => {
    const P = [[0, 0], [4, 0], [5, 3], [2, 5], [-1, 2]];
    perto(area(P), 20, "área");
    const q = quadro([-2.6, 6.6, -0.9, 5.8]);
    q.eixos([-2.2, 6.4], [-0.8, 5.8]);
    q.regiao(P);
    q.poli(P);
    q.txt(P[0], "(0, 0)", "be", "dado", 2, -2);
    q.txt(P[1], "(4, 0)", "bd", "dado", -4, -2);
    q.txt(P[2], "(5, 3)", "d");
    q.txt(P[3], "(2, 5)", "cd", "dado", -2, -2);
    q.txt(P[4], "(−1, 2)", "e");
    q.txt([2, 2.2], "*S* = ?", "m", "pergunta");
    q.txt([2, 2.2], "*S* = 20", "m", "sol");
    return q.pronta("Pentágono de vértices (0, 0), (4, 0), (5, 3), (2, 5) e (−1, 2).");
  },
  "LEMA-1944": () => {
    const W = [-4.6, 5.6, -2.4, 2.6], r = reta(5, 12, 7, W), s = reta(5, 12, -19, W);
    const P = [-13 / 12 * 0 + 1.4, 0]; P[1] = (7 - 5 * P[0]) / 12;
    const H = pe(P, ...s);
    perto(dist(P, H), 2, "distância");
    const q = quadro(W);
    q.eixos([-4.6, 5.4], [-2.4, 2.6]);
    q.seg(...r); q.seg(...s);
    q.txt([0.5, (7 - 2.5) / 12], "5*x* + 12*y* − 7 = 0", "d", "dado", -4, -20);
    q.txt([-0.4, (-19 + 2) / 12], "5*x* + 12*y* + 19 = 0", "e", "dado", 0, 14);
    q.seg(P, H, "pede");
    q.reto(r[0], P, H, "pede");
    q.txt(meio(P, H), "*d* = ?", "d", "pergunta");
    q.txt(meio(P, H), "*d* = 2", "d", "sol");
    return q.pronta("Duas retas paralelas, 5x mais 12y menos 7 igual a zero e 5x mais 12y mais 19 igual a zero, com a distância d entre elas.");
  },
  "LEMA-1945": () => {
    const W = [-7.4, 6.8, -4, 4.8];
    const r = reta(3, 4, 5, [-2.6, 4.6, -2.4, 3.4]), s = reta(12, -5, -1, [-4, 4, -2.6, 3.4]), b1 = reta(3, -11, -10, [-3.6, 3.6, -2.6, 4.4]), b2 = reta(33, 9, 20, [-4, 4, -2.4, 4.4]), I = encontro(...r, ...s);
    perto(dist(encontro(...b1, ...b2), I), 0, "concorrem");
    for (const b of [b1, b2]) { const P = mais(I, menos(b[1], I)); perto(dist(P, pe(P, ...r)), dist(P, pe(P, ...s)), "equidista"); }
    perto(angulo(b1[1], I, b2[1]), 90, "bissetrizes perpendiculares");
    const q = quadro(W);
    q.eixos([-4.4, 5.2], [-2.6, 4.4]);
    q.seg(...r); q.seg(...s);
    q.txt(r[0], "3*x* + 4*y* − 5 = 0", "e", "dado", 2, -2);
    q.txt(s[1], "12*x* − 5*y* + 1 = 0", "d", "dado", -4, -2);
    q.seg(...b1, "sol"); q.seg(...b2, "sol");
    q.txt(b1[0], "3*x* − 11*y* + 10 = 0", "b", "sol", -20, 0);
    q.txt(b2[1], "33*x* + 9*y* − 20 = 0", "b", "sol", 0, 2);
    return q.pronta("As retas 3x mais 4y menos 5 igual a zero e 12x menos 5y mais 1 igual a zero, que se cruzam.");
  },
  "LEMA-1947": () => {
    const P = [3 * Math.SQRT2, 2], T = 1.35;
    perto(P[0] ** 2 / 9 - P[1] ** 2 / 4, 1, "P na hipérbole");
    perto(2 * Math.SQRT2 * P[0] - 3 * P[1], 6, "P na tangente");
    const t = reta(2 * Math.SQRT2, -3, 6, [0.5, 7.6, -1.6, 3.8]);
    perto(Math.min(...volta((s) => meio(t[0], t[1], s), 0, 1, 4000).filter(([x]) => x > 0).map(([x, y]) => { const h = 3 * Math.sqrt(1 + (y * y) / 4); return h - x; })), 0, "reta toca o ramo");
    const q = quadro([-8, 8, -6.2, 4.6], { borda: 22 });
    q.eixos([-8, 8], [-4, 4.4]);
    for (const s of [1, -1]) q.linha(volta((u) => [s * 3 * Math.cosh(u), 2 * Math.sinh(u)], -T, T));
    q.ponto(P);
    q.txt(P, "(3√2, 2)", "e", "dado", -2, -8);
    q.seg(...t, "sol");
    q.txt([0, -5.4], "2√2 *x* − 3*y* = 6", "m", "sol");
    return q.pronta("Hipérbole x² sobre 9 menos y² sobre 4 igual a 1, com o ponto (3 raiz de 2, 2) no ramo direito.");
  },
  "LEMA-1948": () => {
    const F = [3, 0], d = 25 / 3, P = [2, 4 * Math.sqrt(1 - 4 / 25)], H = [d, P[1]];
    perto(dist(P, F), 19 / 5, "distância ao foco");
    perto(dist(P, F) / dist(P, H), 3 / 5, "excentricidade");
    const q = quadro([-5.2, 9, -5, 5.6], { borda: 24 });
    q.eixos([-5.4, 9.2], [-5, 5.4]);
    q.linha(volta((t) => elipse(5, 4, t)));
    q.seg([d, -4.4], [d, 4.6]);
    q.txt([d, -4.4], "*x* = 25/3", "b", "dado", -6, -4);
    q.seg(P, F, "pede", "grosso");
    q.seg([2, 0], P, "dado", "tracejo");
    q.ponto(F); q.ponto(P);
    q.txt(F, "*F*", "bd", "dado", -2, 0);
    q.txt([2, 0], "2", "b");
    q.txt(P, "*P*", "c", "dado", 0, -3);
    q.txt([2.75, 1.1], "?", "d", "pergunta", 1, 0);
    q.txt([2, 1.8], "19/5", "e", "sol", 6);
    q.seg(P, H, "sol", "tracejo");
    q.reto(P, H, [d, 0], "sol");
    q.txt(meio(P, H), "19/3", "c", "sol", 14, 0);
    return q.pronta("Elipse com foco F(3, 0), diretriz x igual a 25 sobre 3 e um ponto P de abscissa 2 ligado ao foco.");
  },
  "LEMA-1949": () => {
    const F1 = [-3, 0], F2 = [3, 0], P = [0, 4], N = [0, 1];
    perto(dist(P, F1) + dist(P, F2), 10, "P na elipse");
    perto(angulo(F1, P, N), angulo(F2, P, N), "bissetriz");
    const q = quadro([-5.4, 5.6, -4.3, 5.7]);
    q.eixos([-5.6, 5.8], [-4.4, 5.4]);
    q.linha(volta((t) => elipse(5, 4, t)));
    q.linha([F1, P, F2]);
    q.ponto(F1); q.ponto(F2); q.ponto(P);
    q.txt(F1, "*F*₁", "b");
    q.txt(F2, "*F*₂", "b");
    q.txt(P, "*P*(0, 4)", "cd", "dado", 0, -4);
    q.seg([0, -1.4], [0, 5.1], "sol", "grosso");
    q.ang(F1, P, N, "", "sol", 30);
    q.ang(N, P, F2, "", "sol", 36);
    q.txt([0, -1.4], "*x* = 0", "bd", "sol", -2, -6);
    return q.pronta("Elipse x² sobre 25 mais y² sobre 16 igual a 1, com o ponto P(0, 4) ligado aos dois focos.");
  },
  "LEMA-1950": () => {
    const r = (t) => 4 / (1 + 0.5 * Math.cos((t * Math.PI) / 180)), F = [0, 0];
    const A = polar(F, r(60), 60), B = polar(F, r(240), 240);
    perto(1 / dist(F, A) + 1 / dist(F, B), 1 / 2, "soma");
    perto(angulo(A, F, B), 180, "corda focal");
    const q = quadro([-8.6, 4, -4.8, 6.8], { borda: 22 });
    q.eixos([-8.6, 4], [-4.8, 4.8]);
    q.linha(volta((t) => polar(F, r(t), t), 0, 360));
    q.seg(A, B);
    q.ponto(F); q.ponto(A); q.ponto(B);
    q.txt(F, "*F*", "bd", "dado", -2, -2);
    q.txt(A, "*A*", "cd");
    q.txt(B, "*B*", "be");
    q.ang([1, 0], F, A, "60°", "dado", 20);
    q.txt([-2.3, 6.3], "1/*FA* + 1/*FB* = ?", "m", "pergunta");
    q.txt([-2.3, 6.3], "1/*FA* + 1/*FB* = 1/2", "m", "sol");
    return q.pronta("Cônica com foco F e uma corda AB que passa por F, com A na direção de 60 graus.");
  },
  "LEMA-1951": () => {
    const A = [-1, 1], B = [2, 4], g = (x) => x * x;
    const curva = volta((x) => [x, g(x)], -1, 2, 300);
    perto(area(curva), 9 / 2 - 3 ** 3 / (6 * 300 ** 2), "área");
    const q = quadro([-4, 3.8, -0.9, 5.9]);
    q.eixos([-3.4, 3.6], [-0.6, 5.8]);
    q.regiao(curva);
    q.curva(g, -2.3, 2.4);
    q.seg([-2.6, -0.6], [3, 5]);
    q.txt([-2.3, g(-2.3)], "*y* = *x*²", "e");
    q.txt([-2.6, -0.6], "*y* = *x* + 2", "e");
    q.txt([0.45, 1.35], "*S*", "m");
    q.txt([1.7, 0.75], "*S* = ?", "d", "pergunta");
    q.txt([1.7, 0.75], "*S* = 9/2", "d", "sol");
    q.ponto(A, "sol"); q.ponto(B, "sol");
    q.txt(A, "(−1, 1)", "e", "sol", -2, 0);
    q.txt(B, "(2, 4)", "d", "sol", 2, 4);
    return q.pronta("Região limitada pela parábola y igual a x² e pela reta y igual a x mais 2.");
  },
  "LEMA-1952": () => {
    const h = Math.sqrt(21), P = [2, h], Q = [2, -h], O = [0, 0], C = [25 / 4, 0], R = 25 / 4;
    for (const X of [P, Q]) { perto(dist(X, O), 5, "c1"); perto(dist(X, [4, 0]), 5, "c2"); perto(dist(X, C), R, "resposta"); }
    perto(dist(O, C), R, "origem");
    const q = quadro([-6, 13.4, -7.2, 7.2], { borda: 20 });
    q.eixos([-6, 13.6], [-7, 7]);
    q.circ(O, 5); q.circ([4, 0], 5);
    q.ponto(P); q.ponto(Q); q.ponto(O);
    q.txt(O, "*O*", "bd", "dado", -2, -2);
    q.circ(C, R, "sol", "grosso");
    return q.pronta("Duas circunferências de raio 5, com centros (0, 0) e (4, 0), seus dois pontos de interseção e a origem marcados.");
  },
  "LEMA-1953": () => {
    const P = [3, 4];
    // Tangentes por P: y − 4 = m(x − 3), com (4 − 3m)² = 16m² + 9
    const ms = [1, -1].map((s) => (-24 + s * Math.sqrt(24 ** 2 + 4 * 7 * 7)) / 14);
    perto(ms[0] * ms[1], -1, "tangentes perpendiculares");
    const toques = ms.map((m) => { const c = 4 - 3 * m; return [(-16 * m) / c, 9 / c]; });
    for (const [x, y] of toques) perto(x * x / 16 + y * y / 9, 1, "toque");
    perto(angulo(toques[0], P, toques[1]), 90, "ângulo");
    perto(dist(P, [0, 0]), 5, "diretora");
    const q = quadro([-6.4, 6.4, -5.5, 5.7]);
    q.eixos([-6.4, 6.4], [-5.5, 5.7]);
    q.linha(volta((t) => elipse(4, 3, t)));
    for (const T of toques) q.seg(P, meio(P, T, 1.25));
    q.reto(toques[0], P, toques[1]);
    q.ponto(P);
    q.txt(P, "*P*", "cd");
    q.circ([0, 0], 5, "sol", "grosso");
    q.txt([-3.6, 4], "*x*² + *y*² = 25", "e", "sol", 6, -6);
    return q.pronta("Elipse com um ponto P de fora, de onde saem duas tangentes perpendiculares entre si.");
  },
  "LEMA-1954": () => {
    const C = [2, -3], t = reta(8, -6, -16, [-5, 4, -5.6, 5.6]), T = pe(C, ...t);
    perto(dist(C, T), 5, "raio");
    const q = quadro([-6, 9, -8.6, 5.6]);
    q.eixos([-6, 8.8], [-8.6, 5.4]);
    q.circ(C, 5);
    q.seg(...t);
    q.txt(t[1], "8*x* − 6*y* + 16 = 0", "d", "dado", -4, -4);
    q.seg(C, T, "pede");
    q.reto(C, T, t[1], "pede");
    q.ponto(C);
    q.txt(C, "(2, −3)", "bd", "dado", -6, 0);
    q.txt(meio(C, T), "*r* = ?", "cd", "pergunta", -4, -2);
    q.txt(meio(C, T), "*r* = 5", "cd", "sol", -4, -2);
    return q.pronta("Circunferência de centro (2, −3) tangente à reta 8x menos 6y mais 16 igual a zero, com o raio r.");
  },
  "LEMA-1955": () => {
    const a = Math.sqrt(8), b = Math.SQRT2, P = [2, 1], t = reta(1, 2, 4, [-0.6, 4.6, -1, 2.4]);
    perto(P[0] ** 2 / 8 + P[1] ** 2 / 2, 1, "P na elipse");
    perto(Math.min(...volta((s) => meio(t[0], t[1], s), 0, 1, 2600).map(([x, y]) => x * x / 8 + y * y / 2 - 1)), 0, "reta toca");
    const q = quadro([-3.4, 4.8, -2, 2.8]);
    q.eixos([-3.4, 4.8], [-2, 2.8]);
    q.linha(volta((s) => elipse(a, b, s)));
    q.ponto(P);
    q.txt(P, "(2, 1)", "cd", "dado", 0, -4);
    q.seg(...t, "sol");
    q.txt([3.9, -0.75], "*x* + 2*y* = 4", "m", "sol");
    return q.pronta("Elipse x² sobre 8 mais y² sobre 2 igual a 1 com o ponto (2, 1) marcado sobre ela.");
  },
  "LEMA-2029": () => {
    // Vista no referencial do próprio plano: só a distância (6) tem escala.
    const A = [3, 1, 4], n = [2, -1, 2], d = (esc3(n, A) + 5) / Math.hypot(...n);
    const H = A.map((v, i) => v - (d * n[i]) / 3);
    perto(esc3(n, H) + 5, 0, "pé no plano");
    perto(Math.hypot(...sub3(A, H)), 6, "distância");
    const P = [0, 6], O = [0, 0];
    perto(dist(P, O), d, "desenho");
    const q = quadro([-7, 7, -2.6, 7]);
    const plano = [[-6.6, -2.2], [3.8, -2.2], [6.6, 2.2], [-3.8, 2.2]];
    q.regiao(plano);
    q.poli(plano);
    q.seg(P, O, "pede");
    q.reto(P, O, [3, 0], "pede");
    q.ponto(P);
    q.txt(P, "(3, 1, 4)", "d", "dado", 2, -2);
    q.txt([-1.2, -2.2], "2*x* − *y* + 2*z* + 5 = 0", "c", "dado", 0, -5);
    q.txt([0, 3.8], "*d* = ?", "d", "pergunta");
    q.txt([0, 3.8], "*d* = 6", "d", "sol");
    return q.pronta("Um ponto (3, 1, 4) acima do plano 2x menos y mais 2z mais 5 igual a zero, com a distância d na perpendicular.");
  },
  "LEMA-2030": () => {
    const A = [1, 2], B = [4, 11], W = [-3.5, 8.5, -2, 12.5], t = reta(3, -1, 1, W);
    for (const [x, y] of [A, B]) perto(3 * x - 1, y, "ponto na reta");
    const q = quadro(W);
    q.eixos([-3.5, 8], [-2, 12.3]);
    q.seg(...t);
    q.ponto(A); q.ponto(B);
    q.txt(A, "(1, 2)", "d");
    q.txt(B, "(4, 11)", "d");
    q.txt([2.6, 6.5], "*y* = ?", "d", "pergunta", 4, 0);
    q.txt([2.6, 6.5], "*y* = 3*x* − 1", "d", "sol", 4, 0);
    return q.pronta("Reta que passa pelos pontos (1, 2) e (4, 11).");
  },
  "LEMA-2031": () => {
    const W = [-2, 10, -1.8, 7.4], P = [8, 1], r = reta(4, -1, 1, W), s = reta(1, 4, 12, [-1.6, 9.8, -1.8, 7.4]);
    const H = encontro(...r, ...s);
    perto(P[0] + 4 * P[1], 12, "P na resposta");
    perto(angulo(P, H, r[1]), 90, "perpendicular");
    const q = quadro(W);
    q.eixos([-2, 10], [-1.6, 7.2]);
    q.seg(...r);
    q.ponto(P);
    q.txt(P, "(8, 1)", "c", "dado", 6, -3);
    q.txt([1.6, 5.4], "*y* = 4*x* − 1", "d");
    q.seg(...s, "sol");
    q.reto(P, H, r[1], "sol");
    q.txt([4.2, 1.95], "*y* = −*x*/4 + 3", "c", "sol", 22, -10);
    return q.pronta("A reta y igual a 4x menos 1 e o ponto (8, 1).");
  },
};

export const semFigura = {
  "LEMA-1939": "a curva no enunciado entregaria a classificação",
  "LEMA-1946": "a curva no enunciado entregaria a classificação",
};
