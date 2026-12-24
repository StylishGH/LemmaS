import { quadro, perto, dist, angulo, area, meio, mais, menos, vezes, polar, pe, encontro, terceiro, circuncentro, incentro } from "../desenho.mjs";

const O = [0, 0];
const graus = (r) => (r * 180) / Math.PI;
/** Ponto a distância `d` de p, na direção de q. */
const rumo = (p, q, d) => meio(p, q, d / dist(p, q));

/** Quadrilátero inscrito com os lados dados em ordem (centro dentro dele). O primeiro lado fica embaixo. */
const inscrito = (lados) => {
  let lo = Math.max(...lados) / 2, hi = 1000;
  const volta = (r) => lados.reduce((t, s) => t + 2 * Math.asin(Math.min(1, s / 2 / r)), 0);
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (volta(m) > 2 * Math.PI) lo = m; else hi = m; }
  const R = (lo + hi) / 2;
  let t = 270 - graus(Math.asin(lados[0] / 2 / R));
  const P = lados.map((s) => { const p = polar(O, R, t); t += 2 * graus(Math.asin(Math.min(1, s / 2 / R))); return p; });
  P.forEach((p, i) => perto(dist(p, P[(i + 1) % 4]), lados[i], `lado ${i + 1}`));
  return { R, P };
};
const caixa = (R, m = 1.12) => [-R * m, R * m, -R * m, R * m];
const vertices = (q, P, nomes, centro) => P.forEach((p, i) => q.txt(rumo(centro, p, dist(centro, p)), nomes[i], (p[1] >= centro[1] ? "c" : "b") + (p[0] >= centro[0] ? "d" : "e")));

/** Duas circunferências separadas e uma tangente comum: interna (s = −1) ou externa (s = 1). */
const tangentes = (r1, r2, d, s) => {
  const A = [0, 0], B = [d, 0], c = (r1 - s * r2) / d, u = [c, Math.sqrt(1 - c * c)];
  return { A, B, T: vezes(u, r1), U: mais(B, vezes(u, s * r2)) };
};

export default {
  "LEMA-0081": () => {
    const { R, P } = inscrito([3, 5, 6, 8]), [A, B, C, D] = P;
    perto(dist(A, C) / dist(B, D), 6 / 7, "AC/BD");
    const q = quadro(caixa(R));
    q.circ(O, R, "dado", "apoio");
    q.poli(P);
    q.seg(A, C, "pede");
    q.seg(B, D, "pede");
    vertices(q, P, ["*A*", "*B*", "*C*", "*D*"], O);
    q.cota(A, B, "3", O);
    q.cota(B, C, "5", O, "dado", 30);
    q.cota(C, D, "6", O);
    q.cota(D, A, "8", O);
    return q.pronta("Quadrilátero ABCD inscrito em uma circunferência, com lados 3, 5, 6 e 8 e as duas diagonais.");
  },
  "LEMA-0082": () => {
    const { R, P } = inscrito([7, 15, 20, 24]);
    perto(R, 12.5, "raio");
    perto(area(P), 234, "área");
    const q = quadro(caixa(R));
    q.regiao(P, "sol");
    q.circ(O, R, "dado", "apoio");
    q.poli(P);
    q.cota(P[0], P[1], "7", O);
    q.cota(P[1], P[2], "15", vezes(meio(P[1], P[2]), 3), "dado", 17);
    q.cota(P[2], P[3], "20", O);
    q.cota(P[3], P[0], "24", O);
    q.txt([3, 1], "*K* = ?", "m", "pergunta");
    q.txt([3, 1], "*K* = 234", "m", "sol");
    return q.pronta("Quadrilátero inscrito em uma circunferência, com lados 7, 15, 20 e 24.");
  },
  "LEMA-0084": () => {
    const P = [[0, 0], [8, 0], [10, 6], [2, 8]], M = P.map((p, i) => meio(p, P[(i + 1) % 4])), c = [5, 3.5];
    perto(area(P), 58, "área de ABCD");
    perto(area(M), 29, "área dos pontos médios");
    const q = quadro([-0.3, 10.6, 0, 8]);
    q.regiao(M, "sol");
    q.poli(P);
    q.poli(M, "pede");
    M.forEach((m) => q.ponto(m, "pede"));
    q.txt(P[0], "*A*(0, 0)", "b");
    q.txt(P[1], "*B*(8, 0)", "b");
    q.txt(P[2], "*C*(10, 6)", "c", "dado", -4, -3);
    q.txt(P[3], "*D*(2, 8)", "c");
    q.txt(c, "?", "m", "pergunta");
    q.txt(c, "29", "m", "sol");
    return q.pronta("Quadrilátero ABCD com o quadrilátero formado pelos pontos médios dos seus lados.");
  },
  "LEMA-0085": () => {
    const A = [0, 0], B = [14, 0], C = [11, 5], D = [3, 5], H = [3, 0], c = [7, 2.5];
    perto(dist(D, C), 8, "base menor");
    perto(dist(D, H), 5, "altura");
    perto(area([A, B, C, D]), 55, "área");
    const q = quadro([0, 14, 0, 5]);
    q.regiao([A, B, C, D], "sol");
    q.poli([A, B, C, D]);
    q.seg(D, H, "dado", "tracejo");
    q.reto(D, H, B);
    q.cota(A, B, "14 m", c);
    q.cota(D, C, "8 m", c);
    q.txt([3, 3.4], "5 m", "d", "dado", -3);
    q.seg(meio(A, D), meio(B, C), "sol", "tracejo");
    perto(dist(meio(A, D), meio(B, C)), 11, "base média");
    q.txt([8.5, 2.5], "11 m", "c", "sol");
    q.txt([8.5, 1], "*S* = 55 m²", "m", "sol");
    return q.pronta("Trapézio com bases de 14 m e 8 m e altura de 5 m.");
  },
  "LEMA-0086": () => {
    const A = [0, 0], B = [18, 0], C = [13, 6], D = [3, 6], M = meio(A, C), N = meio(B, D);
    perto(dist(M, N), 4, "segmento dos pontos médios");
    const q = quadro([0, 18, 0, 6]);
    q.poli([A, B, C, D]);
    q.seg(A, C, "dado", "fino");
    q.seg(B, D, "dado", "fino");
    q.seg(M, N, "pede", "grosso");
    q.ponto(M, "pede");
    q.ponto(N, "pede");
    q.txt(A, "*A*(0, 0)", "b");
    q.txt(B, "*B*(18, 0)", "b");
    q.txt(C, "*C*(13, 6)", "c");
    q.txt(D, "*D*(3, 6)", "c");
    q.txt([9, 3], "?", "b", "pergunta", 0, -2);
    q.txt([9, 3], "4", "b", "sol", 0, -2);
    return q.pronta("Trapézio ABCD com as duas diagonais e o segmento que liga os pontos médios delas.");
  },
  "LEMA-0088": () => {
    const B = [8, 0], T = [5, 0];
    perto(dist(T, O) ** 2 - 25, dist(T, B) ** 2 - 9, "potências iguais");
    perto((dist([5, 4], O) ** 2 - 25) - (dist([5, 4], B) ** 2 - 9), 0, "reta x = 5");
    const q = quadro([-5.5, 11.8, -5.8, 6.2]);
    q.eixos([-5.5, 11.6], [-5.8, 6]);
    q.circ(O, 5);
    q.circ(B, 3);
    q.ponto(O);
    q.ponto(B);
    q.txt(O, "(0, 0)", "be");
    q.txt(B, "(8, 0)", "b");
    q.txt(polar(O, 5, 135), "*r* = 5", "ce");
    q.txt(polar(B, 3, 50), "*r* = 3", "cd");
    q.seg([5, -5.6], [5, 5.6], "sol", "grosso");
    q.txt([5, 4.8], "*x* = 5", "d", "sol");
    return q.pronta("Circunferências de centros (0, 0) e (8, 0), com raios 5 e 3.");
  },
  "LEMA-0089": () => {
    const C = [[0, 0], [6, 0], [0, 8]], r = [2, 4, 6], P = [2, 2];
    C.forEach((c, i) => perto(dist(P, c) ** 2 - r[i] ** 2, 4, `potência ${i + 1}`));
    const q = quadro([-6.3, 10.3, -4.2, 14.2], { alto: 360, borda: 14 });
    C.forEach((c, i) => q.circ(c, r[i]));
    C.forEach((c) => q.ponto(c));
    q.txt(C[0], "(0, 0)", "b");
    q.txt(C[1], "(6, 0)", "b");
    q.txt(C[2], "(0, 8)", "c");
    q.seg(C[0], polar(C[0], 2, 180), "dado", "fino");
    q.seg(C[1], polar(C[1], 4, 0), "dado", "fino");
    q.seg(C[2], polar(C[2], 6, 180), "dado", "fino");
    q.txt(polar(C[0], 2, 180), "2", "e", "dado", 4);
    q.txt([8.4, 0], "4", "c", "dado", 0, 2);
    q.txt([-3, 8], "6", "c");
    q.seg([2, -3.6], [2, 6], "sol", "tracejo");
    q.seg([-5.5, 2], [7, 2], "sol", "tracejo");
    q.ponto(P, "sol");
    q.txt([7.6, 6], "(2, 2)", "d", "sol");
    q.seg([7.4, 6], meio([7.4, 6], P, 0.94), "sol", "fino");
    return q.pronta("Três circunferências de centros (0, 0), (6, 0) e (0, 8) com raios 2, 4 e 6.");
  },
  "LEMA-0090": () => {
    const R = 1, A = polar(O, R, 270), B = polar(O, R, 370), T = [1.35, -1], U = [-1.35, -1];
    perto(angulo(A, O, B), 100, "arco AB");
    perto(angulo(T, A, B), 50, "ângulo de segmento");
    const q = quadro([-1.45, 1.45, -1.25, 1.1]);
    q.circ(O, R);
    q.seg(U, T);
    q.seg(A, B);
    q.arco(O, R, -90, 10, "dado", "grosso");
    q.ponto(A);
    q.ponto(B);
    q.txt(A, "*A*", "b");
    q.txt(B, "*B*", "cd");
    q.txt(U, "*t*", "c");
    q.txt(polar(O, R, -20), "100°", "d", "dado", -3);
    q.ang(T, A, B, "", "pede", 34);
    q.ang(T, A, B, "*θ*", "pergunta", 34);
    q.ang(T, A, B, "", "sol", 34);
    q.txt([-0.35, -0.6], "50°", "m", "sol");
    q.seg([-0.2, -0.63], polar(A, 0.34, 30), "sol", "fino");
    q.seg(O, A, "sol", "tracejo");
    q.seg(O, B, "sol", "tracejo");
    q.ponto(O, "sol");
    q.ang(A, O, B, "100°", "sol", 16);
    return q.pronta("Circunferência com a reta t tangente em A e a corda AB, que determina um arco de 100 graus.");
  },
  "LEMA-0091": () => {
    const R = 1, N1 = polar(O, R, 165), N2 = polar(O, R, 195), F1 = polar(O, R, 40), F2 = polar(O, R, -40);
    const P = encontro(N1, F1, N2, F2);
    perto(angulo(N1, O, N2), 30, "arco próximo");
    perto(angulo(F1, O, F2), 80, "arco distante");
    perto(angulo(F1, P, F2), 25, "ângulo entre as secantes");
    const q = quadro([P[0], 1.4, -1.05, 1.05]);
    q.circ(O, R);
    q.seg(P, F1);
    q.seg(P, F2);
    q.arco(O, R, -40, 40, "dado", "grosso");
    q.arco(O, R, 165, 195, "dado", "grosso");
    [N1, N2, F1, F2].forEach((p) => q.ponto(p));
    q.ponto(P);
    q.txt(P, "*P*", "e");
    q.txt([1, 0], "80°", "d");
    q.txt([-1, 0], "30°", "d");
    q.ang(F1, P, F2, "", "pede", 40);
    q.txt(meio(P, N1, 0.55), "*θ* = ?", "c", "pergunta", -14, -10);
    q.txt(meio(P, N1, 0.55), "*θ* = 25°", "c", "sol", -14, -10);
    return q.pronta("Duas secantes saindo do ponto externo P, que cortam a circunferência em arcos de 30 e 80 graus.");
  },
  "LEMA-0092": () => {
    const A = [0, 0], B = [6, 0], C = [8, 0], P = polar(C, 4, 110);
    perto(dist(P, A), 2 * dist(P, B), "PA = 2 PB");
    for (const x of [4, 12]) perto(dist([x, 0], A), 2 * dist([x, 0], B), `divisor ${x}`);
    const q = quadro([-1, 13.6, -4.6, 5.2]);
    q.seg([-1, 0], [13.4, 0], "dado", "apoio");
    q.seg(A, B);
    q.ponto(A);
    q.ponto(B);
    q.txt(A, "*A*(0, 0)", "b");
    q.txt(B, "*B*(6, 0)", "b", "dado", 12);
    q.txt([3, 4], "*PA* = 2·*PB*", "m");
    q.circ(C, 4, "sol");
    q.seg(A, P, "sol", "fino");
    q.seg(B, P, "sol", "fino");
    q.ponto(P, "sol");
    q.ponto(C, "sol");
    q.ponto([4, 0], "sol");
    q.ponto([12, 0], "sol");
    q.txt(P, "*P*", "c", "sol");
    q.txt(C, "(8, 0)", "c", "sol", 6);
    q.txt([4, 0], "4", "ce", "sol");
    q.txt([12, 0], "12", "cd", "sol");
    q.txt(polar(C, 4, -45), "*r* = 4", "bd", "sol");
    return q.pronta("Pontos A(0, 0) e B(6, 0) no plano, com a condição PA igual a 2 vezes PB.");
  },
  "LEMA-0093": () => {
    const R = 6, A = polar(O, R, 240), B = polar(O, R, 300), P = polar(O, R, 110);
    perto(dist(A, B), 6, "AB");
    perto(angulo(A, P, B), 30, "ângulo do arco capaz");
    const q = quadro([-6.6, 6.6, -6.2, 6.6], { borda: 22 });
    q.arco(O, R, -60, 240);
    q.seg(A, B);
    q.seg(P, A, "dado", "fino");
    q.seg(P, B, "dado", "fino");
    q.ang(A, P, B, "30°", "dado", 50);
    q.ponto(A);
    q.ponto(B);
    q.ponto(P);
    q.txt(A, "*A*", "be");
    q.txt(B, "*B*", "bd");
    q.cota(A, B, "6", O);
    q.txt([2.6, 1], "*R* = ?", "m", "pergunta");
    q.seg(O, A, "sol", "tracejo");
    q.seg(O, B, "sol", "tracejo");
    q.ponto(O, "sol");
    q.ang(A, O, B, "60°", "sol", 22);
    q.cota(O, B, "*R* = 6", A, "sol", 26, 0.35);
    return q.pronta("Segmento AB de comprimento 6 visto sob 30 graus de um ponto P do arco capaz.");
  },
  "LEMA-0094": () => {
    const C = [4, 0], inv = (p) => vezes(p, 16 / (p[0] ** 2 + p[1] ** 2));
    for (const t of [20, 90, 135]) perto(inv(polar(C, 4, t))[0], 2, `imagem do ponto a ${t} graus`);
    const q = quadro([-4.6, 9.6, -5.2, 5.6]);
    q.eixos([-4.6, 9.4], [-5.2, 5.4]);
    q.circ(O, 4, "dado", "tracejo fino");
    q.circ(C, 4);
    q.ponto(O);
    q.ponto(C);
    q.txt(O, "*O*", "be");
    q.txt(C, "(4, 0)", "cd", "dado", 1, -2);
    q.txt(polar(O, 4, 135), "raio 4", "ce");
    q.seg([2, -5], [2, 5], "sol", "grosso");
    q.txt([2, 4.6], "*x* = 2", "d", "sol", -4, -8);
    q.ponto([8, 0], "sol");
    q.ponto([2, 0], "sol");
    q.txt([8, 0], "8", "cd", "sol");
    q.txt([2, 0], "2", "be", "sol");
    return q.pronta("Circunferência de inversão de centro O e raio 4 e a circunferência de centro (4, 0) e raio 4, que passa por O.");
  },
  "LEMA-0095": () => {
    const B = [0, 0], C = [14, 0], A = terceiro(B, C, 13, 15), D = [5, 0];
    perto(dist(A, B), 13, "AB");
    perto(dist(A, C), 15, "AC");
    perto(Math.cos((angulo(A, B, C) * Math.PI) / 180), 5 / 13, "cos B");
    perto(Math.cos((angulo(A, C, B) * Math.PI) / 180), 3 / 5, "cos C");
    const q = quadro([0, 14, -3.6, 12]);
    q.poli([A, B, C]);
    q.ang(A, B, C);
    q.ang(A, C, B);
    q.txt(A, "*A*", "c");
    q.txt(B, "*B*", "e");
    q.txt(C, "*C*", "d");
    q.cota(A, B, "13", C);
    q.cota(A, C, "15", B);
    q.txt([0, -3], "cos *B* = 5/13", "m", "dado", 30);
    q.txt([14, -3], "cos *C* = 3/5", "m", "dado", -30);
    q.txt([7, 0], "?", "b", "pergunta");
    q.seg(A, D, "sol", "tracejo");
    q.reto(A, D, C, "sol");
    q.txt([2.5, 0], "5", "b", "sol");
    q.txt([9.5, 0], "9", "b", "sol");
    return q.pronta("Triângulo ABC com AB igual a 13, AC igual a 15 e os cossenos dos ângulos B e C.");
  },
  "LEMA-0096": () => {
    const B = [0, 0], C = [14, 0], A = terceiro(B, C, 13, 15), o = circuncentro(A, B, C), D = pe(A, B, C), E = menos(vezes(o, 2), A);
    perto(dist(A, C), 15, "b");
    perto(dist(A, B), 13, "c");
    perto(dist(o, B), 65 / 8, "R");
    perto(dist(A, D), 12, "altura");
    const R = 65 / 8;
    const q = quadro([o[0] - R, o[0] + R, o[1] - R, o[1] + R], { borda: 20 });
    q.circ(o, R, "dado", "apoio");
    q.poli([A, B, C]);
    q.seg(A, D, "pede", "tracejo");
    q.reto(A, D, C, "pede");
    q.seg(o, B, "dado", "fino");
    q.ponto(o);
    q.cota(A, C, "15", B, "dado", 15, 0.4);
    q.cota(A, B, "13", C);
    q.cota(B, C, "*a*", A);
    q.txt(meio(o, B, 0.45), "65/8", "c", "dado", -4, -2);
    q.txt([D[0], 6.4], "*hₐ*", "e", "pergunta", 4);
    q.txt([D[0], 6.4], "12", "e", "sol", 4);
    q.seg(A, E, "sol", "fino");
    q.ponto(E, "sol");
    return q.pronta("Triângulo de lados b igual a 15 e c igual a 13 inscrito em um círculo de raio 65/8, com a altura relativa ao lado a.");
  },
  "LEMA-0097": () => {
    const A = [2, 6], B = [0, 0], C = [8, 0], H = [2, 2], G = [2, -2], o = circuncentro(A, B, C), r = dist(o, A);
    perto((H[0] - A[0]) * (C[0] - B[0]) + (H[1] - A[1]) * (C[1] - B[1]), 0, "AH perpendicular a BC");
    perto((H[0] - B[0]) * (C[0] - A[0]) + (H[1] - B[1]) * (C[1] - A[1]), 0, "BH perpendicular a AC");
    perto(dist(G, o), r, "simétrico no circuncírculo");
    const q = quadro([o[0] - r, o[0] + r, o[1] - r, o[1] + r], { borda: 22 });
    q.circ(o, r, "dado", "apoio");
    q.poli([A, B, C]);
    q.ponto(H);
    q.txt(A, "*A*(2, 6)", "ce", "dado", 8, -2);
    q.txt(B, "*B*(0, 0)", "be", "dado", 14, 4);
    q.txt(C, "*C*(8, 0)", "bd", "dado", -14, 4);
    q.txt(H, "*H*(2, 2)", "d");
    q.seg(A, G, "sol", "tracejo");
    q.reto(A, [2, 0], C, "sol");
    q.ponto(G, "sol");
    q.txt(G, "*H′*(2, −2)", "cd", "sol", 4, -2);
    return q.pronta("Triângulo A(2, 6), B(0, 0), C(8, 0) com o ortocentro H(2, 2) e o circuncírculo.");
  },
  "LEMA-0098": () => {
    const A = [0, 12], B = [-5, 0], C = [9, 0], D = pe(A, B, C), E = pe(B, A, C), F = pe(C, A, B), H = [0, 15 / 4];
    const I = incentro(D, E, F);
    perto(I[0], H[0], "incentro órtico x");
    perto(I[1], H[1], "incentro órtico y");
    const q = quadro([-5, 9, 0, 12]);
    q.poli([A, B, C]);
    q.poli([D, E, F], "pede");
    [D, E, F].forEach((p) => q.ponto(p, "pede"));
    q.txt(A, "*A*(0, 12)", "c");
    q.txt(B, "*B*(−5, 0)", "b");
    q.txt(C, "*C*(9, 0)", "b");
    q.seg(A, D, "sol", "tracejo");
    q.seg(B, E, "sol", "tracejo");
    q.seg(C, F, "sol", "tracejo");
    q.ponto(H, "sol");
    q.txt([2.4, 8.8], "*I* = (0, 15/4)", "d", "sol", 14);
    q.seg([2.7, 8.6], meio([2.7, 8.6], H, 0.93), "sol", "fino");
    return q.pronta("Triângulo A(0, 12), B(−5, 0), C(9, 0) com o triângulo formado pelos pés das três alturas.");
  },
  "LEMA-0099": () => {
    const B = [0, 0], C = [14, 0], A = terceiro(B, C, 13, 15), D = pe(A, B, C), E = pe(B, A, C), F = pe(C, A, B);
    perto(area([A, B, C]), 84, "área");
    perto(dist(circuncentro(A, B, C), A), 65 / 8, "R");
    perto(dist(D, E) + dist(E, F) + dist(F, D), 1344 / 65, "perímetro órtico");
    const q = quadro([0, 14, -2, 12]);
    q.poli([A, B, C]);
    q.poli([D, E, F], "pede");
    [D, E, F].forEach((p) => q.ponto(p, "pede"));
    q.cota(A, B, "13", C);
    q.cota(A, C, "15", B);
    q.cota(B, C, "14", A, "dado", 15, 0.7);
    q.seg(A, D, "sol", "tracejo");
    q.seg(B, E, "sol", "tracejo");
    q.seg(C, F, "sol", "tracejo");
    q.txt([7, -2], "perímetro órtico = 1344/65", "m", "sol");
    return q.pronta("Triângulo de lados 13, 14 e 15 com o triângulo órtico, formado pelos pés das alturas.");
  },
  "LEMA-0100": () => {
    const R = 5, t = graus(Math.asin(3 / 5)), A = polar(O, R, 270 - t), B = polar(O, R, 270 + t);
    const C = polar(O, R, 270 + t + 100), D = polar(O, R, 270 + t + 100 + (360 - 2 * t - 100 - 80));
    const E = encontro(A, C, B, D);
    perto(dist(A, B), 6, "a");
    perto(angulo(A, E, B), 90, "diagonais perpendiculares");
    perto(dist(C, D), 8, "c");
    const q = quadro(caixa(R));
    q.circ(O, R, "dado", "apoio");
    q.poli([A, B, C, D]);
    q.seg(C, D, "pede", "grosso");
    q.seg(A, C, "dado", "fino");
    q.seg(B, D, "dado", "fino");
    q.reto(A, E, B);
    q.ponto(O);
    q.seg(O, polar(O, R, 0), "dado", "tracejo");
    q.txt(meio(O, polar(O, R, 0), 0.3), "5", "b");
    q.cota(A, B, "6", vezes(meio(A, B), 3), "dado", 14);
    q.cota(C, D, "*c* = ?", O, "pergunta");
    q.cota(C, D, "8", O, "sol");
    return q.pronta("Quadrilátero inscrito em um círculo de raio 5, com diagonais perpendiculares, um lado igual a 6 e o lado oposto c.");
  },
  "LEMA-0101": () => {
    const A = [-4, 0], B = [0, 8], C = [6, 0], D = [0, -3], E = O, F = pe(E, A, B), M = encontro(F, E, C, D);
    perto(M[0], 3, "M x");
    perto(M[1], -1.5, "M y");
    const o = circuncentro(A, B, C), r = dist(o, A);
    perto(dist(o, D), r, "D no circuncírculo");
    const q = quadro([o[0] - r, o[0] + r, o[1] - r, o[1] + r], { borda: 24 });
    q.circ(o, r, "dado", "apoio");
    q.poli([A, B, C, D]);
    q.seg(A, C, "dado", "fino");
    q.seg(B, D, "dado", "fino");
    q.reto(B, E, A);
    q.seg(F, M, "dado", "tracejo");
    q.reto(A, F, E);
    q.ponto(M, "pede");
    q.txt(A, "*A*(−4, 0)", "be", "dado", 14, 4);
    q.txt(B, "*B*(0, 8)", "c");
    q.txt(C, "*C*(6, 0)", "d", "dado", -4, 14);
    q.txt(D, "*D*(0, −3)", "b", "dado", -10);
    q.txt(E, "*E*", "cd", "dado", -3, -2);
    q.txt(M, "?", "c", "pergunta", 2, -4);
    q.txt([4.3, -2.8], "(3, −3/2)", "d", "sol");
    q.igual(C, M, 1, "sol");
    q.igual(M, D, 1, "sol");
    return q.pronta("Quadrilátero cíclico ABCD com diagonais perpendiculares em E e a reta por E perpendicular a AB.");
  },
  "LEMA-0102": () => {
    const E = O, A = [-5, 0], C = [7, 0], B = polar(E, 4, 210), D = polar(E, 6, 30), P = [A, B, C, D];
    perto(dist(A, C), 12, "diagonal 12");
    perto(dist(B, D), 10, "diagonal 10");
    perto(angulo(C, E, D), 30, "ângulo");
    perto(area(P), 30, "área");
    const q = quadro([-5, 7, -2.4, 3.4]);
    q.regiao(P, "sol");
    q.poli(P);
    q.seg(A, C, "dado", "tracejo");
    q.seg(B, D, "dado", "tracejo");
    q.ang(C, E, D, "30°", "dado", 44);
    q.txt([-2, 0], "12", "b");
    q.txt(meio(E, D, 0.75), "10", "bd", "dado", -2, -4);
    q.txt([3, -2.1], "*S* = ?", "m", "pergunta");
    q.txt([3, -2.1], "*S* = 30", "m", "sol");
    return q.pronta("Quadrilátero com diagonais de medidas 10 e 12 que formam um ângulo de 30 graus.");
  },
  "LEMA-0103": () => {
    const A = [0, 0], B = [13, 0], T = terceiro(A, B, 5, 12);
    perto(dist(A, T), 5, "raio 5");
    perto(dist(B, T), 12, "raio 12");
    perto(angulo(A, T, B), 90, "ortogonais");
    perto(dist(A, B), 13, "distância");
    const q = quadro([-5.5, 25.5, -12.5, 12.5], { borda: 12 });
    q.circ(A, 5);
    q.circ(B, 12);
    q.seg(A, T, "dado", "fino");
    q.seg(B, T, "dado", "fino");
    q.reto(A, T, B);
    q.seg(A, B, "pede");
    q.ponto(A);
    q.ponto(B);
    q.cota(A, T, "5", B, "dado", 13);
    q.cota(B, T, "12", A);
    q.txt([9, 0], "*d* = ?", "b", "pergunta");
    q.txt([9, 0], "*d* = 13", "b", "sol");
    return q.pronta("Duas circunferências ortogonais de raios 5 e 12, com os raios perpendiculares num ponto comum.");
  },
  "LEMA-0104": () => {
    const { A, B, T, U } = tangentes(3, 2, 13, -1);
    perto(dist(T, U), 12, "tangente interna");
    perto(angulo(A, T, U), 90, "contato 1");
    perto(angulo(B, U, T), 90, "contato 2");
    const q = quadro([-3, 15, -4.2, 4.2], { borda: 20 });
    q.circ(A, 3);
    q.circ(B, 2);
    q.seg(A, B, "dado", "tracejo");
    q.seg(A, T, "dado", "fino");
    q.seg(B, U, "dado", "fino");
    q.reto(A, T, U);
    q.reto(B, U, T);
    q.seg(T, U, "pede", "grosso");
    q.ponto(A);
    q.ponto(B);
    q.ponto(T, "pede");
    q.ponto(U, "pede");
    q.cota(A, T, "3", B, "dado", 12);
    q.cota(B, U, "2", A, "dado", 12);
    q.txt([10, 0], "13", "c");
    q.txt(meio(T, U, 0.3), "?", "cd", "pergunta");
    q.txt(meio(T, U, 0.3), "12", "cd", "sol");
    return q.pronta("Dois círculos de raios 3 e 2 com centros a 13 de distância e uma tangente comum interna.");
  },
  "LEMA-0105": () => {
    const { A, B, T, U } = tangentes(10, 2, 17, 1);
    perto(dist(T, U), 15, "tangente externa");
    perto(angulo(A, T, U), 90, "contato 1");
    perto(angulo(B, U, T), 90, "contato 2");
    const q = quadro([-10, 23, -10, 10.5], { borda: 20 });
    q.circ(A, 10);
    q.circ(B, 2);
    q.seg(A, B, "dado", "tracejo");
    q.seg(A, T, "dado", "fino");
    q.seg(B, U, "dado", "fino");
    q.reto(A, T, U);
    q.reto(B, U, T);
    q.seg(T, U, "pede", "grosso");
    q.ponto(A);
    q.ponto(B);
    q.ponto(T, "pede");
    q.ponto(U, "pede");
    q.cota(A, T, "10 cm", B, "dado", 15);
    q.txt(polar(B, 2, 0), "2 cm", "d", "dado", -4);
    q.txt([12.5, 0], "17 cm", "b");
    q.cota(T, U, "?", A, "pergunta");
    q.cota(T, U, "15 cm", A, "sol");
    return q.pronta("Duas polias de raios 10 cm e 2 cm com centros a 17 cm e um trecho de tangente externa comum.");
  },
  "LEMA-2001": () => {
    const A = [4.5, 9], B = [0, 0], C = [12, 0], F = meio(A, B, 2 / 3), E = meio(A, C, 3 / 4);
    const P = encontro(B, E, C, F), D = encontro(A, P, B, C);
    perto(dist(A, F) / dist(F, B), 2, "AF/FB");
    perto(dist(A, E) / dist(E, C), 3, "AE/EC");
    perto(dist(A, P) / dist(P, D), 5, "AP/PD");
    const q = quadro([0, 12, 0, 9]);
    q.poli([A, B, C]);
    q.seg(A, D);
    q.seg(B, E);
    q.seg(C, F);
    q.seg(A, P, "pede", "grosso");
    q.seg(P, D, "pede", "grosso");
    q.ponto(P);
    q.txt(A, "*A*", "c");
    q.txt(B, "*B*", "be");
    q.txt(C, "*C*", "bd");
    q.txt(D, "*D*", "b");
    q.txt(E, "*E*", "cd");
    q.txt(F, "*F*", "ce");
    q.txt(P, "*P*", "cd", "dado", 2, -4);
    q.cota(A, F, "2*x*", C);
    q.cota(F, B, "*x*", C);
    q.cota(A, E, "3*y*", B);
    q.cota(E, C, "*y*", B);
    q.cota(A, P, "5*t*", C, "sol", 12, 0.62);
    q.cota(P, D, "*t*", C, "sol", 12, 0.45);
    return q.pronta("Triângulo ABC com as cevianas AD, BE e CF concorrendo em P, com as razões em AB e em AC.");
  },
  "LEMA-2002": () => {
    const Z = [0, 0], X = [4, 0], Y = [0, 3], s = Math.sqrt(3) / 2;
    // vértice externo de cada triângulo equilátero
    const fora = (p, r, oposto) => {
      const m = meio(p, r), v = menos(r, p), n = [-v[1] * s, v[0] * s];
      const a = mais(m, n), b = menos(m, n);
      return dist(a, oposto) > dist(b, oposto) ? a : b;
    };
    const lados = [[Z, X, Y], [Z, Y, X], [X, Y, Z]].map(([p, r, o]) => [p, r, fora(p, r, o)]);
    const G = lados.map((t) => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3]);
    lados.forEach(([p, r, v], i) => { perto(dist(p, v), dist(p, r), `equilátero ${i}`); perto(dist(r, v), dist(p, r), `equilátero ${i}`); });
    G.forEach((g, i) => perto(dist(g, G[(i + 1) % 3]) ** 2, 25 / 3 + 4 * Math.sqrt(3), "lado ao quadrado"));
    const todos = lados.flat(), xs = todos.map((p) => p[0]), ys = todos.map((p) => p[1]);
    const q = quadro([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], { alto: 340, borda: 14 });
    lados.forEach((t) => q.poli(t, "dado", "fino"));
    q.poli([Z, X, Y]);
    q.reto(X, Z, Y);
    q.poli(G, "pede", "grosso");
    G.forEach((g) => q.ponto(g, "pede"));
    q.txt([2.9, 0], "4", "b", "dado", 0, -2);
    q.txt([0, 2.3], "3", "e", "dado", 2);
    q.txt([2, 1.5], "5", "cd", "dado", -2, 2);
    q.txt(meio(G[1], G[2], 0.75), "*ℓ*", "c", "pede");
    q.txt([-0.6, -2.9], "*ℓ*² = 25/3 + 4√3", "m", "sol", -6);
    return q.pronta("Triângulo retângulo 3, 4 e 5 com triângulos equiláteros externos e o triângulo formado pelos centros deles.");
  },
};

export const semFigura = {
  "LEMA-0087": "com raio 10 e essas tangentes os quatro círculos se sobrepõem, e a figura fiel com seis tangentes fica ilegível",
};
