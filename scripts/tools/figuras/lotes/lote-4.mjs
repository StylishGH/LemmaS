import { quadro, perto, dist, angulo, area, meio, mais, menos, vezes, polar, cruz, pe, encontro, terceiro, circuncentro, incentro } from "../desenho.mjs";

const graus = (r) => (r * 180) / Math.PI;
const reta = (p, a, b) => dist(p, pe(p, a, b));
const unit = (a, b) => vezes(menos(b, a), 1 / dist(a, b));
const semi = (a, b, c) => (dist(a, b) + dist(b, c) + dist(c, a)) / 2;
/** Quadrilátero inscrito com os lados dados (centro na origem, lado AB embaixo). */
const ciclico = (lados) => {
  let lo = Math.max(...lados) / 2, hi = 1000;
  const soma = (R) => lados.reduce((t, s) => t + 2 * graus(Math.asin(Math.min(1, s / 2 / R))), 0);
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (soma(m) > 360) lo = m; else hi = m; }
  const arcos = lados.map((s) => 2 * graus(Math.asin(s / 2 / lo)));
  let t = 270 - arcos[0] / 2;
  const P = lados.map((_, i) => { const p = polar([0, 0], lo, t); t += arcos[i]; return p; });
  lados.forEach((s, i) => perto(dist(P[i], P[(i + 1) % 4]), s, "lado inscrito"));
  return { P, R: lo };
};
/** Triângulo com circuncírculo (origem, R) e incírculo (I, r), partindo do vértice em `t` graus. */
const poncelet = (R, r, I, t) => {
  const A = polar([0, 0], R, t), v = menos(I, A), base = graus(Math.atan2(v[1], v[0])), meia = graus(Math.asin(r / dist(A, I)));
  const [B, C] = [base - meia, base + meia].map((g) => { const u = polar([0, 0], 1, g); return mais(A, vezes(u, -2 * (A[0] * u[0] + A[1] * u[1]))); });
  perto(reta(I, B, C), r, "terceiro lado toca o incírculo");
  return [A, B, C];
};
const vertices = (q, P, nomes, lados, c = "dado") => P.forEach((p, i) => q.txt(p, nomes[i], lados[i], c));

export default {
  "LEMA-0026": () => {
    const B = [0, 0], C = [5, 0], A = terceiro(B, C, 9, 6);
    const F = mais(A, vezes(unit(B, A), 3));
    const D = encontro(A, mais(A, mais(unit(B, A), unit(A, C))), B, C);
    perto(dist(A, B), 9, "AB"); perto(dist(A, C), 6, "AC");
    perto(angulo(F, A, D), angulo(D, A, C), "bissetriz externa");
    perto(dist(C, D), 10, "resposta CD'");
    const q = quadro([0, 15, 0, Math.max(A[1], F[1])]);
    q.poli([A, B, C]);
    q.seg(C, D);
    q.seg(A, F, "dado", "apoio");
    q.seg(A, D);
    q.ang(F, A, D, "", "dado", 20); q.ang(D, A, C, "", "dado", 25);
    q.seg(C, D, "pede", "grosso");
    q.txt(A, "*A*", "e"); q.txt(B, "*B*", "be"); q.txt(C, "*C*", "b"); q.txt(D, "*D′*", "b");
    q.cota(A, B, "9", C); q.cota(A, C, "6", B); q.cota(B, C, "5", A);
    q.cota(C, D, "*x* = ?", A, "pergunta");
    q.cota(C, D, "10", A, "sol");
    return q.pronta("Triângulo ABC com lados 9, 6 e 5 e a bissetriz externa em A cortando o prolongamento de BC em D linha.");
  },
  "LEMA-0027": () => {
    const O = [0, 0], P = [5, 0];
    // PA = 3: A no círculo de raio 7 e a 3 de P
    const x = (49 - 9 + 25) / 10, A = [x, Math.sqrt(49 - x * x)], B = mais(P, vezes(unit(A, P), 8));
    perto(dist(A, O), 7, "A no círculo"); perto(dist(A, P), 3, "PA"); perto(dist(B, O), 7, "resposta: B no círculo"); perto(dist(P, B), 8, "PB");
    const q = quadro([-7, 7, -7, 7]);
    q.circ(O, 7);
    q.seg(A, P); q.seg(P, B, "pede", "grosso");
    q.seg(O, P, "dado", "apoio");
    q.seg(O, [-7, 0], "dado", "fino");
    q.ponto(O); q.ponto(P); q.ponto(A); q.ponto(B);
    q.txt([-3.5, 0], "7", "c"); q.txt([2.5, 0], "5", "c");
    q.txt(O, "*O*", "b"); q.txt(P, "*P*", "d"); q.txt(A, "*A*", "cd"); q.txt(B, "*B*", "be");
    q.cota(A, P, "3", [14, -3], "dado", 13);
    q.cota(P, B, "*x* = ?", [9, -6], "pergunta");
    q.cota(P, B, "8", [9, -6], "sol");
    return q.pronta("Círculo de raio 7 com o ponto P a 5 do centro e uma corda AB passando por P, com PA igual a 3.");
  },
  "LEMA-0028": () => {
    const { P, R } = ciclico([25, 39, 60, 52]), [A, B, C, D] = P;
    perto(dist(A, C), 56, "AC"); perto(dist(B, D), 63, "resposta BD");
    const q = quadro([-R, R, -R, R]);
    q.circ([0, 0], R, "dado", "apoio");
    q.poli(P);
    q.seg(A, C); q.seg(B, D, "pede");
    P.forEach((p, i) => { q.ponto(p); q.txt(vezes(p, 1.15), `*${"ABCD"[i]}*`, "m"); });
    const O = [0, 0];
    q.cota(A, B, "25", vezes(meio(A, B), 2), "dado", 13); q.cota(B, C, "39", vezes(meio(B, C), 2), "dado", 14); q.cota(C, D, "60", O, "dado", 12); q.cota(D, A, "52", O, "dado", 12);
    q.txt(meio(A, C, 0.72), "56", "c", "dado", -6, -1);
    q.txt(meio(B, D, 0.65), "*x* = ?", "d", "pergunta", 0, -4);
    q.txt(meio(B, D, 0.65), "63", "d", "sol", 0, -4);
    return q.pronta("Quadrilátero ABCD inscrito com lados 25, 39, 60 e 52, diagonal AC igual a 56 e a diagonal BD destacada.");
  },
  "LEMA-0029": () => {
    const { P, R } = ciclico([2, 3, 4, 5]), [A, B, C, D] = P;
    perto(dist(B, D) / dist(A, C), 13 / 11, "resposta BD/AC");
    const q = quadro([-R, R, -R, R]);
    q.circ([0, 0], R, "dado", "apoio");
    q.poli(P);
    q.seg(A, C, "pede"); q.seg(B, D, "pede");
    P.forEach((p, i) => { q.ponto(p); q.txt(vezes(p, 1.15), `*${"ABCD"[i]}*`, "m"); });
    const O = [0, 0];
    q.cota(A, B, "2", O); q.cota(B, C, "3", vezes(meio(B, C), 2), "dado", 13); q.cota(C, D, "4", O); q.cota(D, A, "5", O);
    return q.pronta("Quadrilátero ABCD inscrito num círculo, com lados 2, 3, 4 e 5 e as duas diagonais.");
  },
  "LEMA-0030": () => {
    const A = [0, 0], B = [9, 0], C = [-6, 8];
    perto(dist(A, C), 10, "lado 10"); perto(dist(B, C), 17, "lado 17"); perto(area([A, B, C]), 36, "resposta área");
    const q = quadro([-6, 9, 0, 8]);
    q.poli([A, B, C]);
    q.cota(A, B, "9", C); q.cota(A, C, "10", B); q.cota(B, C, "17", A);
    q.txt([0.6, 2], "*S* = ?", "m", "pergunta", -4, 0);
    q.txt([0.4, 1.9], "36", "m", "sol", -2, 0);
    return q.pronta("Triângulo de lados 9, 10 e 17.");
  },
  "LEMA-0031": () => {
    const r = 3, a = (140 - Math.sqrt(140 ** 2 - 4 * 19 * 31)) / 38, t = [a, 7 - a, 2 + a, 10 - a];
    // pontos de tangência no círculo de centro na origem
    const meios = t.map((x) => graus(Math.atan(r / x)));
    perto(meios.reduce((s, x) => s + x, 0), 180, "fecha o quadrilátero");
    let g = 0; const dirs = [];
    for (let i = 0; i < 4; i++) { dirs.push(g); g += (90 - meios[i]) + (90 - meios[(i + 1) % 4]); }
    let P = dirs.map((d, i) => polar([0, 0], Math.hypot(r, t[i]), d));
    // gira para CD ficar embaixo
    const v = menos(P[3], P[2]), giro = 180 - graus(Math.atan2(v[1], v[0]));
    P = P.map((p) => polar([0, 0], Math.hypot(...p), graus(Math.atan2(p[1], p[0])) + giro));
    const [A, B, C, D] = P, O = [0, 0];
    [7, 9, 12, 10].forEach((s, i) => { perto(dist(P[i], P[(i + 1) % 4]), s, "lado"); perto(reta(O, P[i], P[(i + 1) % 4]), 3, "tangente"); });
    perto(area(P), 57, "resposta área");
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
    const q = quadro([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]);
    q.poli(P);
    q.circ(O, r);
    const F = pe(O, C, D);
    q.seg(O, F, "dado", "fino"); q.ponto(O); q.txt(meio(O, F), "3", "d");
    P.forEach((p, i) => { q.ponto(p); q.txt(mais(p, vezes(unit(O, p), 0.9)), `*${"ABCD"[i]}*`, "m"); });
    q.cota(A, B, "7", O); q.cota(B, C, "9", O); q.cota(C, D, "12", O);
    q.cota(D, A, "*x* = ?", O, "pergunta");
    q.cota(D, A, "10", O, "sol");
    return q.pronta("Quadrilátero ABCD circunscrito a um círculo de raio 3, com AB 7, BC 9, CD 12 e DA desconhecido.");
  },
  "LEMA-0032": () => {
    const A = [0, 0], B = [20, 0], C = terceiro(A, B, 7, 15);
    const I = incentro(A, B, C), O = circuncentro(A, B, C);
    perto(dist(A, C), 7, "lado 7"); perto(dist(B, C), 15, "lado 15");
    perto(reta(I, A, B), 2, "resposta r"); perto(dist(O, A), 12.5, "resposta R");
    const q = quadro([-2.5, 22.5, O[1] - 12.5, O[1] + 12.5], { borda: 14 });
    q.poli([A, B, C]);
    q.circ(O, 12.5, "pede"); q.circ(I, 2, "pede");
    const T = pe(I, A, B);
    q.seg(I, T, "pede", "fino"); q.seg(O, B, "pede", "fino"); q.ponto(O, "pede"); q.ponto(I, "pede");
    q.cota(A, C, "7", B, "dado", 21); q.cota(C, B, "15", A, "dado", 13); q.cota(A, B, "20", C, "dado", 14, 0.7);
    q.txt([I[0], 0], "*r*", "b", "pergunta"); q.txt(meio(O, B), "*R*", "bd", "pergunta", -4, -2);
    q.txt([I[0], 0], "2", "b", "sol"); q.txt(meio(O, B), "25/2", "bd", "sol", -4, -2);
    return q.pronta("Triângulo de lados 7, 15 e 20 com o círculo inscrito de raio r e o circunscrito de raio R.");
  },
  "LEMA-0033": () => {
    const B = [0, 0], C = [9, 0], A = terceiro(B, C, 11, 10), I = incentro(A, B, C), r = reta(I, B, C);
    const D = pe(I, B, C), E = pe(I, C, A), F = pe(I, A, B);
    perto(dist(A, B), 11, "AB"); perto(dist(C, A), 10, "CA");
    perto(dist(A, F), 6, "resposta AF"); perto(dist(B, D), 5, "resposta BD"); perto(dist(C, E), 4, "resposta CE");
    const q = quadro([0, 9, 0, A[1]]);
    q.poli([A, B, C]);
    q.circ(I, r);
    q.seg(A, F, "pede", "grosso"); q.seg(B, D, "pede", "grosso"); q.seg(C, E, "pede", "grosso");
    q.ponto(D); q.ponto(E); q.ponto(F);
    q.txt(A, "*A*", "c"); q.txt(B, "*B*", "be"); q.txt(C, "*C*", "bd");
    q.txt(D, "*D*", "b"); q.txt(E, "*E*", "d"); q.txt(F, "*F*", "e");
    q.cota(B, C, "9", A, "dado", 17, 0.8); q.cota(C, A, "10", B, "dado", 16, 0.8); q.cota(A, B, "11", C, "dado", 16, 0.75);
    q.cota(A, F, "6", C, "sol"); q.cota(B, D, "5", A, "sol", 17); q.cota(C, E, "4", B, "sol");
    return q.pronta("Triângulo ABC de lados 9, 10 e 11 com o círculo inscrito tocando os lados em D, E e F.");
  },
  "LEMA-0034": () => {
    const O = [0, 0], B = polar(O, 10, 210), C = polar(O, 10, 330), A = polar(O, 10, 105);
    const H = mais(mais(A, B), C);
    perto(angulo(B, A, C), 60, "ângulo A");
    perto(reta(H, B, pe(B, A, C)), 0, "H na altura de B"); perto(dist(A, H), 10, "resposta AH");
    const q = quadro([-10, 10, -10, 10]);
    q.circ(O, 10, "dado", "apoio");
    q.poli([A, B, C]);
    q.seg(A, pe(A, B, C), "dado", "tracejo fino"); q.seg(B, pe(B, A, C), "dado", "tracejo fino");
    q.reto(B, pe(A, B, C), A); q.reto(A, pe(B, A, C), B);
    q.seg(A, H, "pede", "grosso");
    q.ang(B, A, C, "", "dado", 22); q.txt(A, "60°", "b", "dado", 19, 34);
    const R1 = polar(O, 10, 25);
    q.seg(O, R1, "dado", "fino"); q.ponto(O); q.txt(meio(O, R1, 0.6), "10", "c"); q.txt(O, "*O*", "b");
    q.ponto(H, "pede");
    q.txt(A, "*A*", "c"); q.txt(B, "*B*", "be"); q.txt(C, "*C*", "bd"); q.txt(H, "*H*", "e", "pede");
    q.txt(meio(A, H, 0.75), "?", "e", "pergunta", 4, 0);
    q.txt(meio(A, H, 0.75), "10", "e", "sol", 5, 0);
    return q.pronta("Triângulo acutângulo ABC inscrito num círculo de raio 10, com ângulo A de 60 graus e o segmento de A ao ortocentro H.");
  },
  "LEMA-0035": () => {
    const R = 13, r = 6, d = Math.sqrt(13), O = [0, 0], I = polar(O, d, 205), P = poncelet(R, r, I, 85);
    perto(dist(incentro(...P), I), 0, "I é o incentro"); perto(dist(circuncentro(...P), incentro(...P)), d, "resposta OI");
    const q = quadro([-13, 13, -13, 13], { borda: 16 });
    q.circ(O, R, "dado", "apoio");
    q.poli(P); q.circ(I, r);
    const T = pe(I, P[1], P[2]), U = polar(O, R, 25);
    q.seg(O, U, "dado", "fino"); q.seg(I, T, "dado", "fino");
    q.seg(O, I, "pede", "grosso"); q.ponto(O); q.ponto(I);
    q.txt(meio(O, U, 0.55), "13", "c", "dado", -2, 0); q.txt(meio(I, T), "6", "d");
    q.txt(O, "*O*", "b", "dado", 5, -1); q.txt(I, "*I*", "e");
    q.txt(meio(O, I), "?", "c", "pergunta", -3, -2);
    q.txt(meio(O, I), "√{13}", "c", "sol", -8, -5);
    return q.pronta("Triângulo com circuncírculo de centro O e raio 13 e círculo inscrito de centro I e raio 6.");
  },
  "LEMA-0036": () => {
    const R = 25 / 4, O = [0, 0], cA = Math.acos(0.28), meiaA = graus(cA);
    const B = polar(O, R, 270 - meiaA), C = polar(O, R, 270 + meiaA), A = polar(O, R, 90);
    const D = pe(O, B, C), E = pe(O, C, A), F = pe(O, A, B), I = incentro(A, B, C);
    perto(dist(O, D), 7 / 4, "distância a BC"); perto(dist(O, E), 15 / 4, "distância a CA"); perto(dist(O, F), 15 / 4, "distância a AB");
    perto(reta(I, B, C), 3, "resposta r");
    const q = quadro([-R, R, -R, R], { borda: 8 });
    q.circ(O, R, "dado", "apoio");
    q.poli([A, B, C]);
    [[D, B], [E, C], [F, A]].forEach(([X, v]) => { q.seg(O, X); q.reto(O, X, v); });
    q.seg(O, B, "dado", "tracejo fino"); q.ponto(O);
    q.txt(meio(O, B, 0.62), "25/4", "c", "dado", 0, 0);
    q.txt(meio(O, D), "7/4", "d"); q.txt(meio(O, E, 0.35), "15/4", "bd", "dado", -16, -1); q.txt(meio(O, F, 0.35), "15/4", "be", "dado", 16, -1);
    q.circ(I, 3, "sol"); q.seg(I, mais(I, [0, 3]), "sol", "fino"); q.ponto(I, "sol");
    q.txt(mais(I, [0, 1.5]), "3", "e", "sol", 4, 0);
    return q.pronta("Triângulo acutângulo inscrito num círculo de raio 25/4, com as distâncias do centro aos lados marcadas.");
  },
  "LEMA-0037": () => {
    const B = [0, 0], C = [14, 0], A = terceiro(B, C, 13, 15), D = [5, 0];
    perto(dist(A, B), 13, "AB"); perto(dist(A, C), 15, "AC"); perto(dist(A, D), 12, "resposta AD");
    const q = quadro([0, 14, 0, A[1]]);
    q.poli([A, B, C]); q.seg(A, D, "pede"); q.ponto(D);
    q.txt(A, "*A*", "c"); q.txt(B, "*B*", "be"); q.txt(C, "*C*", "bd"); q.txt(D, "*D*", "b");
    q.cota(A, B, "13", C); q.cota(A, C, "15", B); q.cota(B, D, "5", A); q.cota(D, C, "9", A, "sol");
    q.txt(meio(A, D, 0.55), "*x* = ?", "d", "pergunta");
    q.txt(meio(A, D, 0.55), "12", "d", "sol");
    return q.pronta("Triângulo ABC com AB 13, AC 15 e o ponto D em BC a 5 de B, ligado ao vértice A.");
  },
  "LEMA-0038": () => {
    const A = [3.5, 8], B = [0, 0];
    const C2 = [3.5 + 12 * Math.cos(-Math.PI / 4), 8 + 12 * Math.sin(-Math.PI / 4)];
    const M = meio(B, C2), E = meio(A, M), F = encontro(B, E, A, C2);
    perto(dist(A, C2), 12, "AC"); perto(dist(A, F), 4, "resposta AF");
    const q = quadro([0, C2[0], Math.min(0, C2[1]), 8]);
    q.poli([A, B, C2]);
    q.seg(A, M); q.seg(B, F);
    q.igual(B, M, 1); q.igual(M, C2, 1); q.igual(A, E, 2); q.igual(E, M, 2);
    q.ponto(M); q.ponto(E); q.ponto(F);
    q.seg(A, F, "pede", "grosso");
    q.txt(A, "*A*", "c"); q.txt(B, "*B*", "be"); q.txt(C2, "*C*", "bd"); q.txt(M, "*M*", "b"); q.txt(E, "*E*", "e", "dado", -2, -8); q.txt(F, "*F*", "d", "dado", 0, -5);
    q.txt(meio(A, C2, 0.72), "*AC* = 12", "cd");
    q.cota(A, F, "?", B, "pergunta");
    q.cota(A, F, "4", B, "sol");
    q.cota(F, C2, "8", [14, 8], "sol");
    return q.pronta("Triângulo ABC com a mediana AM, o ponto médio E de AM e a reta BE cortando AC em F.");
  },
  "LEMA-0039": () => {
    const A = [3, 7], B = [0, 0], C = [10, 0];
    const D = meio(B, C, 2 / 5), E = meio(C, A, 3 / 7), F = meio(A, B, 2 / 3), X = encontro(A, D, B, E);
    perto(dist(B, D) / dist(D, C), 2 / 3, "BD:DC"); perto(dist(C, E) / dist(E, A), 3 / 4, "CE:EA"); perto(dist(A, F) / dist(F, B), 2, "AF:FB");
    perto(cruz(C, F, X), 0, "resposta: CF passa pelo encontro");
    const q = quadro([0, 10, 0, 7]);
    q.poli([A, B, C]);
    q.ponto(D); q.ponto(E); q.ponto(F);
    q.txt(A, "*A*", "c"); q.txt(B, "*B*", "be"); q.txt(C, "*C*", "bd"); q.txt(D, "*D*", "b"); q.txt(E, "*E*", "cd"); q.txt(F, "*F*", "e");
    q.cota(B, D, "2", A); q.cota(D, C, "3", A); q.cota(C, E, "3", B); q.cota(E, A, "4", B); q.cota(A, F, "2", C); q.cota(F, B, "1", C);
    q.seg(A, D, "sol"); q.seg(B, E, "sol"); q.seg(C, F, "sol"); q.ponto(X, "sol");
    return q.pronta("Triângulo ABC com os pontos D, E e F nos lados, dividindo BC em 2 para 3, CA em 3 para 4 e AB em 2 para 1.");
  },
  "LEMA-0040": () => {
    const { P, R } = ciclico([3, 4, 5, 6]), [A, B, C, D] = P;
    perto(dist(A, C) * dist(B, D), 39, "resposta produto máximo");
    const q = quadro([-R, R, -R, R]);
    q.poli(P);
    q.seg(A, C, "pede"); q.seg(B, D, "pede");
    q.circ([0, 0], R, "sol", "fino");
    P.forEach((p, i) => { q.ponto(p); q.txt(vezes(p, 1.15), `*${"ABCD"[i]}*`, "m"); });
    const O = [0, 0];
    q.cota(A, B, "3", O, "dado", 23); q.cota(B, C, "4", O); q.cota(C, D, "5", O); q.cota(D, A, "6", O);
    return q.pronta("Quadrilátero convexo ABCD com lados 3, 4, 5 e 6 e as duas diagonais.");
  },
  "LEMA-0041": () => {
    const R = 18, r = 5, O = [0, 0], I = [-12, 0], P = poncelet(R, r, I, 60);
    perto(dist(incentro(...P), I), 0, "I é o incentro"); perto(dist(circuncentro(...P), incentro(...P)), 12, "resposta OI");
    const q = quadro([-18, 18, -18, 18], { borda: 16 });
    q.circ(O, R);
    q.poli(P); q.circ(I, r);
    const T = pe(I, P[1], P[2]), U = polar(O, R, -30);
    q.seg(O, U, "dado", "fino"); q.seg(I, T, "dado", "fino");
    q.seg(O, I, "pede", "grosso"); q.ponto(O); q.ponto(I);
    q.txt(meio(O, U, 0.6), "18", "cd", "dado", -4, 0); q.txt(meio(I, T), "5", "c");
    q.txt(meio(O, I, 0.45), "?", "c", "pergunta");
    q.txt(meio(O, I, 0.45), "12", "c", "sol");
    return q.pronta("Triângulo inscrito num círculo de raio 18 e circunscrito a um círculo de raio 5, com os dois centros ligados.");
  },
  "LEMA-0042": () => {
    const O = [0, 0], a = polar(O, 10, 100), b = polar(O, 10, 20), S = mais(a, b), s = Math.hypot(...S);
    const c = polar(O, 10, graus(Math.atan2(S[1], S[0])) - graus(Math.acos((44 - s * s) / (20 * s))));
    const P = [a, b, c], H = mais(S, c), G = vezes(H, 1 / 3), N = vezes(H, 1 / 2);
    perto(dist(O, H), 12, "OH"); perto(cruz(a, H, pe(a, b, c)), 0, "H na altura"); perto(dist(O, G), 4, "resposta OG");
    perto(dist(N, meio(a, b)), 5, "raio dos nove pontos"); perto(dist(N, meio(b, c)), 5, "raio dos nove pontos 2");
    const ys = [-10, 10, H[1]], xs = [-10, 10, H[0]];
    const q = quadro([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], { borda: 20 });
    q.circ(O, 10, "dado", "apoio");
    q.poli(P);
    q.circ(N, 5, "pede");
    q.seg(O, H, "dado", "tracejo"); q.seg(O, G, "pede", "grosso");
    const U = polar(O, 10, 215);
    q.seg(O, U, "dado", "fino"); q.txt(meio(O, U, 0.75), "10", "c", "dado", -4, -2);
    q.ponto(O); q.ponto(H); q.ponto(G);
    q.txt(O, "*O*", "b"); q.txt(H, "*H*", "d", "dado", -2, 4); q.txt(G, "*G*", "c");
    q.txt([-10, 9.3], "*OG* = ?", "d", "pergunta", -22);
    q.txt(H, "*OH* = 12", "c", "dado", 6, -14);
    q.txt([-10, 9.3], "*OG* = 4", "d", "sol", -22);
    const M = polar(N, 5, -60);
    q.seg(N, M, "sol", "fino"); q.ponto(N, "sol"); q.txt(meio(N, M), "5", "e", "sol", 5, 4);
    return q.pronta("Triângulo inscrito num círculo de raio 10, com circuncentro O, baricentro G, ortocentro H a 12 de O e o círculo dos nove pontos.");
  },
  "LEMA-0043": () => {
    const c1 = [0, 0], c2 = [8, 0], c3 = [0, 6], X = [3, 3];
    const pot = (c, r) => dist(X, c) ** 2 - r * r;
    perto(pot(c1, 3), pot(c2, 5), "potências 1 e 2"); perto(pot(c1, 3), pot(c3, 3), "potências 1 e 3");
    const q = quadro([-7, 14, -5, 10], { borda: 16 });
    q.eixos([-3.6, 13.6], [-4.6, 9.8]);
    q.circ(c1, 3); q.circ(c2, 5); q.circ(c3, 3);
    [c1, c2, c3].forEach((c) => q.ponto(c));
    q.txt([-3, 0], "(0, 0)", "ce", "dado", 4, 0); q.txt(c2, "(8, 0)", "b"); q.txt([-3, 6], "(0, 6)", "e", "dado", 4, 0);
    const u = polar(c1, 3, 225), v = polar(c2, 5, 45), w = polar(c3, 3, 45);
    q.seg(c1, u, "dado", "fino"); q.seg(c2, v, "dado", "fino"); q.seg(c3, w, "dado", "fino");
    q.txt(meio(c1, u, 0.6), "3", "e", "dado", 4, -6); q.txt(meio(c2, v), "5", "e", "dado", 4, -6); q.txt(meio(c3, w), "3", "e", "dado", 4, -6);
    q.seg([3, -3.5], [3, 8], "sol", "tracejo"); q.seg([-3, 3], [9, 3], "sol", "tracejo");
    q.ponto(X, "sol"); q.txt(X, "(3, 3)", "bd", "sol", 14, -2);
    return q.pronta("Três círculos de centros (0, 0), (8, 0) e (0, 6) e raios 3, 5 e 3.");
  },
  "LEMA-0044": () => {
    const B = [0, 0], C = [5, 0], A = terceiro(B, C, 6, 4), I = incentro(A, B, C);
    const D = encontro(A, I, B, C), D2 = encontro(A, mais(A, mais(unit(B, A), unit(A, C))), B, C);
    perto(dist(A, B), 6, "AB"); perto(dist(A, C), 4, "AC"); perto(dist(B, D), 3, "BD"); perto(dist(D, D2), 12, "resposta DD'"); perto(angulo(D, A, D2), 90, "bissetrizes perpendiculares");
    const F = mais(A, vezes(unit(B, A), 2.4));
    const q = quadro([0, 15, -1.8, Math.max(A[1], F[1])]);
    q.poli([A, B, C]); q.seg(C, D2); q.seg(A, F, "dado", "apoio");
    q.seg(A, D); q.seg(A, D2);
    q.ang(B, A, D, "", "dado", 18); q.ang(D, A, C, "", "dado", 22); q.ang(F, A, D2, "", "dado", 14); q.ang(D2, A, C, "", "dado", 17);
    q.seg(D, D2, "pede", "grosso"); q.ponto(D); q.ponto(D2);
    q.txt(A, "*A*", "e"); q.txt(B, "*B*", "be"); q.txt(C, "*C*", "b"); q.txt(D, "*D*", "b"); q.txt(D2, "*D′*", "b");
    q.cota(A, B, "6", C); q.txt(meio(A, C, 0.55), "4", "d", "dado", -3, -3);
    q.cota(B, C, "*BC* = 5", A, "dado", 36, 0.3);
    q.txt(meio(D, D2, 0.6), "*x* = ?", "c", "pergunta");
    q.txt(meio(D, D2, 0.6), "12", "c", "sol");
    q.cota(D, C, "2", A, "sol", 17); q.cota(C, D2, "10", A, "sol", 17, 0.6);
    return q.pronta("Triângulo ABC com lados 6, 4 e 5 e as bissetrizes interna e externa de A cortando a reta BC em D e D linha.");
  },
  "LEMA-0045": () => {
    const B = [0, 0], C = [6, 0], A = [3, 4], O = circuncentro(A, B, C), R = dist(O, A);
    const D = pe(O, B, C), E = pe(O, C, A), F = pe(O, A, B);
    perto(dist(A, B), 5, "lado 5"); perto(dist(O, D) + dist(O, E) + dist(O, F), 37 / 8, "resposta soma");
    const q = quadro([O[0] - R, O[0] + R, O[1] - R, O[1] + R]);
    q.circ(O, R, "dado", "apoio");
    q.poli([A, B, C]);
    [[D, B], [E, C], [F, A]].forEach(([X, v]) => { q.seg(O, X, "pede"); q.reto(O, X, v); });
    q.ponto(O); q.txt(O, "*O*", "c", "dado", 0, -4);
    q.cota(A, B, "5", C); q.cota(A, C, "5", B); q.cota(B, C, "6", A);
    q.txt(meio(O, D), "7/8", "d", "sol", -3, 3); q.txt(meio(O, E), "15/8", "b", "sol", 14, 2); q.txt(meio(O, F), "15/8", "b", "sol", -14, 2);
    return q.pronta("Triângulo de lados 5, 5 e 6 inscrito num círculo, com os segmentos perpendiculares do circuncentro aos três lados.");
  },
  "LEMA-0046": () => {
    const A = [0, 0], B = [6, 0], C = [0, 8], P = [7, 1], X = pe(P, A, B), Y = pe(P, A, C), Z = pe(P, B, C), O = circuncentro(A, B, C);
    perto(dist(X, [7, 0]), 0, "pé em AB"); perto(dist(Y, [0, 1]), 0, "pé em AC"); perto(dist(O, P), 5, "resposta: P no círculo");
    perto((X[1] - Y[1]) / (X[0] - Y[0]), -1 / 7, "resposta inclinação"); perto(cruz(Y, X, Z), 0, "pés alinhados");
    const q = quadro([-2, 8, -1, 9], { borda: 16 });
    q.poli([A, B, C]);
    q.seg(B, X, "dado", "tracejo"); q.seg(P, X, "dado", "tracejo"); q.seg(P, Y, "dado", "tracejo");
    q.reto(A, X, P); q.reto(C, Y, P);
    [P, X, Y].forEach((p) => q.ponto(p));
    q.txt(A, "*A*", "be"); q.txt(B, "*B*", "b", "dado", -6, 0); q.txt(C, "*C*", "e"); q.txt(P, "*P*", "d", "dado", 6, 2);
    q.txt(X, "(7, 0)", "bd", "dado", -2, 0); q.txt(Y, "(0, 1)", "cd", "dado", 3, -7);
    q.circ(O, 5, "sol", "fino"); q.seg(P, Z, "sol", "tracejo"); q.seg(Y, X, "sol"); q.ponto(Z, "sol");
    return q.pronta("Triângulo com A na origem, B em (6, 0) e C em (0, 8), o ponto P em (7, 1) e as perpendiculares de P a AB e AC.");
  },
  "LEMA-0047": () => {
    const A = [0, 0], B = [13, 0], C = terceiro(A, B, 9, 8), I = incentro(A, B, C), F = pe(I, A, B), r = dist(I, F);
    const a = 8, b = 9, c = 13, J = [0, 1].map((i) => (-a * A[i] + b * B[i] + c * C[i]) / (-a + b + c)), T = pe(J, A, B), ra = dist(J, T);
    perto(dist(B, C), 8, "BC"); perto(dist(A, C), 9, "CA"); perto(reta(J, B, C), ra, "ex-círculo toca BC"); perto(reta(J, A, C), ra, "ex-círculo toca AC");
    perto(dist(A, F), 7, "resposta AF"); perto(dist(A, T), 15, "resposta ex");
    const q = quadro([-0.8, J[0] + ra, -5.2, Math.max(J[1] + ra, C[1])], { borda: 14 });
    q.poli([A, B, C]);
    q.seg(B, T, "dado", "tracejo"); q.seg(C, mais(A, vezes(unit(A, C), 15.8)), "dado", "tracejo");
    q.circ(I, r); q.circ(J, ra);
    q.ponto(F, "pede"); q.ponto(T, "pede");
    q.txt(A, "*A*", "e"); q.txt(B, "*B*", "c", "dado", -2, -2); q.txt(C, "*C*", "c", "dado", -4, 0);
    q.txt(meio(C, B, 0.25), "8", "d", "dado", -3, -3); q.txt(meio(A, C), "9", "ce", "dado", 2, 2); q.txt(meio(A, B, 0.3), "13", "c", "dado", 0, 2);
    q.txt(F, "?", "b", "pergunta"); q.txt(T, "?", "b", "pergunta");
    // cotas abaixo da reta AB
    const y1 = -1.7, y2 = -3.9;
    q.seg([0, y1], [7, y1], "sol", "fino"); q.seg([0, y1 - 0.4], [0, y1 + 0.4], "sol", "fino"); q.seg([7, y1 - 0.4], [7, y1 + 0.4], "sol", "fino");
    q.txt([3.5, y1], "7", "b", "sol", 0, -3);
    q.seg([0, y2], [15, y2], "sol", "fino"); q.seg([0, y2 - 0.4], [0, y2 + 0.4], "sol", "fino"); q.seg([15, y2 - 0.4], [15, y2 + 0.4], "sol", "fino");
    q.txt([5, y2], "15", "b", "sol", 0, -3);
    return q.pronta("Triângulo de lados 8, 9 e 13 com o círculo inscrito e o ex-inscrito oposto a A, marcando onde tocam a reta AB.");
  },
  "LEMA-0048": () => {
    // ex-raios 2, 3 e 6: lados 3, 4 e 5
    const A = [0, 0], B = [4, 0], C = [0, 3], lados = [dist(B, C), dist(A, C), dist(A, B)], V = [A, B, C];
    const ex = (k) => { const w = lados.map((l, i) => (i === k ? -l : l)), s = w.reduce((t, x) => t + x); return [0, 1].map((j) => V.reduce((t, v, i) => t + w[i] * v[j], 0) / s); };
    const J = [0, 1, 2].map(ex), raios = [reta(J[0], B, C), reta(J[1], A, C), reta(J[2], A, B)];
    const rs = [...raios].sort((x, y) => x - y);
    perto(rs[0], 2, "ex-raio 2"); perto(rs[1], 3, "ex-raio 3"); perto(rs[2], 6, "ex-raio 6");
    const I = incentro(A, B, C), r = reta(I, A, B);
    perto(r, 1, "resposta r"); perto(area(V), 6, "resposta S"); perto(dist(circuncentro(A, B, C), A), 2.5, "resposta R");
    const xs = J.flatMap((j, i) => [j[0] - raios[i], j[0] + raios[i]]), ys = J.flatMap((j, i) => [j[1] - raios[i], j[1] + raios[i]]);
    const q = quadro([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], { borda: 8 });
    q.poli(V);
    J.forEach((j, i) => {
      q.circ(j, raios[i]);
      const lado = [[B, C], [A, C], [A, B]][i], T = pe(j, ...lado);
      // raio desenhado para o lado oposto ao ponto de tangência, onde há espaço
      const U = mais(j, menos(j, T));
      q.seg(j, U, "dado", "fino"); q.ponto(j);
      q.txt(meio(j, U), String(+raios[i].toFixed(0)), i === 1 ? "c" : "d");
    });
    q.circ(I, r, "pede");
    q.txt(I, "*r*", "m", "pergunta");
    q.txt(I, "1", "m", "sol");
    return q.pronta("Triângulo com os três círculos ex-inscritos, de raios 2, 3 e 6, e o círculo inscrito de raio r.");
  },
  "LEMA-0050": () => {
    
    const A = [0, 0], B = [12, 0], K = terceiro(A, B, 12 * Math.sin((50 * Math.PI) / 180) / Math.sin((70 * Math.PI) / 180), 12 * Math.sin((60 * Math.PI) / 180) / Math.sin((70 * Math.PI) / 180));
    perto(angulo(A, K, B), 70, "ângulo C");
    const D = meio(B, K, 0.48), E = meio(K, A, 0.5), F = meio(A, B, 0.52);
    const O1 = circuncentro(A, E, F), O2 = circuncentro(B, D, F), M = menos(vezes(pe(F, O1, O2), 2), F);
    perto(dist(M, circuncentro(K, D, E)), dist(K, circuncentro(K, D, E)), "M no terceiro círculo");
    perto(angulo(D, M, E), 110, "resposta DME");
    const O3 = circuncentro(K, D, E);
    const todos = [[O1, dist(O1, A)], [O2, dist(O2, B)], [O3, dist(O3, K)]];
    const q = quadro([Math.min(0, ...todos.map(([o, r]) => o[0] - r)), Math.max(12, ...todos.map(([o, r]) => o[0] + r)), Math.min(0, ...todos.map(([o, r]) => o[1] - r)), Math.max(K[1], ...todos.map(([o, r]) => o[1] + r))], { borda: 22 });
    q.poli([A, B, K]);
    q.circ(O1, dist(O1, A), "dado", "apoio"); q.circ(O2, dist(O2, B), "dado", "apoio");
    q.circ(O3, dist(O3, K), "sol", "fino");
    q.seg(M, D, "pede"); q.seg(M, E, "pede");
    [D, E, F, M].forEach((p) => q.ponto(p));
    q.ang(A, K, B, "", "dado", 18); q.txt(K, "70°", "b", "dado", 0, 16);
    q.txt(A, "*A*", "be"); q.txt(B, "*B*", "bd"); q.txt(K, "*C*", "c"); q.txt(D, "*D*", "cd", "dado", 2, -6); q.txt(E, "*E*", "e", "dado", -2, -4); q.txt(F, "*F*", "b", "dado", 0, 8); q.txt(M, "*M*", "e", "dado", -3, 7);
    q.ang(D, M, E, "", "pede", 14);
    q.txt(M, "?", "c", "pergunta", 0, -20);
    q.txt(M, "110°", "c", "sol", 0, -24);
    return q.pronta("Triângulo ABC com ângulo C de 70 graus, pontos D, E e F nos lados e os círculos AEF e BDF se cortando em M.");
  },
  "LEMA-0051": () => {
    const h = Math.sqrt(32), A = [0, 0], B = [8, 0], C = [6, h], D = [2, h], P = [A, B, C, D], I = [4, h / 2], O = circuncentro(A, B, C);
    [8, 6, 4, 6].forEach((s, i) => { perto(dist(P[i], P[(i + 1) % 4]), s, "lado"); perto(reta(I, P[i], P[(i + 1) % 4]), h / 2, "tangente"); });
    perto(dist(O, D), dist(O, A), "inscritível"); perto(area(P), 24 * Math.SQRT2, "resposta área");
    const R = dist(O, A);
    const q = quadro([4 - R, 4 + R, O[1] - R, O[1] + R], { borda: 16 });
    q.circ(O, R, "dado", "apoio");
    q.poli(P); q.circ(I, h / 2, "dado", "fino");
    q.cota(A, B, "8", I); q.cota(B, C, "6", I); q.cota(C, D, "4", I, "dado", 22); q.cota(D, A, "6", I);
    q.txt(I, "*S* = ?", "m", "pergunta");
    q.txt(I, "24√2", "m", "sol");
    return q.pronta("Quadrilátero de lados 8, 6, 4 e 6 inscrito num círculo e circunscrito a outro.");
  },
  "LEMA-0052": () => {
    const P = [0, 0], A = polar(P, 4, -14), B = polar(P, 15, -14), C = polar(P, 5, 20), D = polar(P, 12, 20), O = circuncentro(A, B, C), R = dist(O, A);
    perto(dist(O, D), R, "D no mesmo círculo"); perto(dist(C, D), 7, "resposta CD");
    const q = quadro([-0.9, O[0] + R, O[1] - R, O[1] + R], { borda: 16 });
    q.circ(O, R);
    q.seg(P, B); q.seg(P, C); q.seg(C, D, "pede", "grosso");
    [P, A, B, C, D].forEach((p) => q.ponto(p));
    q.txt(P, "*P*", "e"); q.txt(A, "*A*", "bd", "dado", -2, 0); q.txt(B, "*B*", "bd"); q.txt(C, "*C*", "c", "dado", -3, -1); q.txt(D, "*D*", "cd");
    q.cota(P, A, "4", O); q.cota(P, C, "5", O);
    q.txt(meio(A, B), "*PB* = 15", "b", "dado", 0, 2);
    q.txt(meio(C, D), "*x* = ?", "bd", "pergunta", -6, -2);
    q.txt(meio(C, D), "7", "bd", "sol", -4, -2);
    return q.pronta("Duas secantes a um círculo a partir do ponto externo P, com PA igual a 4, PB igual a 15 e PC igual a 5.");
  },
};

export const semFigura = {
  "LEMA-0049": "os pontos dados ficam até 12 raios fora do círculo; em escala o hexágono some",
};
