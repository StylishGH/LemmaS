import { quadro, perto, dist, meio, mais, menos, vezes, polar, cruz, angulo, area, pe, encontro, terceiro, circuncentro, incentro } from "../desenho.mjs";

/** Nomeia vértices: [ponto, nome, lado, camada?] */
const nomes = (q, lista) => lista.forEach(([p, t, lado, c]) => q.txt(p, t, lado, c));
/** Segundo ponto em que a reta que sai de P (na circunferência) e passa por Q corta a circunferência de centro O. */
const outro = (O, P, Q) => { const d = menos(Q, P), v = menos(O, P); return mais(P, vezes(d, (2 * (d[0] * v[0] + d[1] * v[1])) / (d[0] ** 2 + d[1] ** 2))); };
const graus = (c, p) => (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI;

export default {
  "LEMA-2621": () => {
    // corte perpendicular aos planos: a altura é a coordenada na direção da normal unitária (2, 3, 6)/7
    const h1 = (6 * (5 / 6)) / 7, h2 = (6 * (-16 / 6)) / 7;
    const A = [2.4, h1], B = [2.4, h2];
    perto(dist(A, B), 3, "distância entre os planos");
    const q = quadro([0, 6, h2 - 0.7, h1 + 0.7]);
    q.seg([0, h1], [6, h1]);
    q.seg([0, h2], [6, h2]);
    q.txt([6, h1], "2*x* + 3*y* + 6*z* − 5 = 0", "c", "dado", -90);
    q.txt([6, h2], "2*x* + 3*y* + 6*z* + 16 = 0", "b", "dado", -90);
    q.seg(A, B, "pede");
    q.reto([5, h1], A, B, "pede");
    q.reto([5, h2], B, A, "pede");
    q.txt(meio(A, B), "*d* = ?", "d", "pergunta");
    q.txt(meio(A, B), "*d* = 3", "d", "sol");
    return q.pronta("Corte lateral de dois planos paralelos, com a distância d entre eles marcada na direção perpendicular.");
  },
  "LEMA-0001": () => {
    const B = [0, 0], C = [9, 0], A = terceiro(B, C, 7, 8), D = [3, 0];
    perto(dist(A, B), 7, "AB"); perto(dist(A, C), 8, "AC"); perto(dist(A, D), 6, "AD");
    const q = quadro([0, 9, 0, A[1]]);
    q.poli([A, B, C]);
    q.seg(A, D, "pede");
    q.ponto(D);
    nomes(q, [[A, "*A*", "c"], [B, "*B*", "be"], [C, "*C*", "bd"], [D, "*D*", "b"]]);
    q.cota(B, A, "7", C);
    q.cota(A, C, "8", B);
    q.cota(B, D, "3", A);
    q.cota(B, C, "9", A, "dado", 23);
    q.txt(meio(A, D), "*x* = ?", "d", "pergunta");
    q.txt(meio(A, D), "6", "d", "sol");
    q.cota(D, C, "6", A, "sol");
    return q.pronta("Triângulo ABC de lados 7, 8 e 9 com o ponto D em BC, a 3 de B, e o segmento AD.");
  },
  "LEMA-0002": () => {
    const A = [0, 0], C = [10, 0], B = [3, 7], F = meio(A, B, 2 / 3), D = meio(B, C, 3 / 4), E = encontro(F, D, A, C);
    perto(dist(A, F), 2 * dist(F, B), "AF = 2FB"); perto(dist(B, D), 3 * dist(D, C), "BD = 3DC");
    perto(dist(C, E), 2, "CE"); perto(dist(A, E), 12, "E além de C");
    const q = quadro([0, 12, 0, 7]);
    q.poli([A, B, C]);
    q.seg(C, E, "dado", "tracejo");
    q.seg(F, E);
    [F, D, E].forEach((p) => q.ponto(p));
    nomes(q, [[A, "*A*", "be"], [B, "*B*", "c"], [C, "*C*", "b"], [E, "*E*", "bd"], [F, "*F*", "ce"], [D, "*D*", "cd"]]);
    q.cota(A, F, "2*m*", C);
    q.cota(F, B, "*m*", C);
    q.cota(B, D, "3*n*", A);
    q.cota(D, C, "*n*", E, "dado", 17, 0.6);
    q.cota(A, C, "10", B);
    q.seg(C, E, "pede", "tracejo");
    q.cota(C, E, "?", B, "pergunta");
    q.cota(C, E, "2", B, "sol");
    return q.pronta("Triângulo ABC com F em AB, D em BC e a reta FD cortando o prolongamento de AC no ponto E.");
  },
  "LEMA-0003": () => {
    const A = [0, 0], C = [22, 0], B = [8, 15], F = meio(A, B, 3 / 5), D = meio(B, C, 4 / 9), E = [12, 0];
    const P = encontro(A, D, C, F), E2 = encontro(B, P, A, C);
    perto(E2[0], E[0], "concorrência"); perto(dist(C, E), 10, "CE");
    const q = quadro([0, 22, 0, 15], { alto: 290, borda: 44 });
    q.poli([A, B, C]);
    q.seg(A, D); q.seg(B, E); q.seg(C, F);
    [D, E, F, P].forEach((p) => q.ponto(p));
    nomes(q, [[A, "*A*", "be"], [B, "*B*", "c"], [C, "*C*", "bd"], [D, "*D*", "cd"], [E, "*E*", "b"], [F, "*F*", "ce"]]);
    q.cota(A, F, "3*m*", C);
    q.cota(F, B, "2*m*", C);
    q.cota(B, D, "4*n*", A);
    q.cota(D, C, "5*n*", A);
    q.cota(A, C, "22", B, "dado", 36);
    q.seg(E, C, "pede");
    q.cota(E, C, "?", B, "pergunta");
    q.cota(E, C, "10", B, "sol");
    q.cota(A, E, "12", B, "sol");
    return q.pronta("Triângulo ABC com as cevianas AD, BE e CF passando por um mesmo ponto e lado AC igual a 22.");
  },
  "LEMA-0004": () => {
    const B = [0, 0], C = [10, 0];
    const lado = (10 * Math.sin((45 * Math.PI) / 180)) / Math.sin((60 * Math.PI) / 180);
    const A = polar(B, lado, 75), D = encontro(A, mais(A, polar([0, 0], 1, graus(A, B) + 30)), B, C);
    const E = encontro(B, polar(B, 1, 30), A, C), P = encontro(A, D, B, E), F = encontro(C, P, A, B);
    perto(angulo(B, A, C), 60, "Â"); perto(angulo(A, C, B), 45, "Ĉ"); perto(angulo(B, A, D), 30, "bissetriz");
    perto(angulo(C, B, E), 30, "CBE"); perto(angulo(E, B, A), 45, "EBA");
    const s = (g) => Math.sin((g * Math.PI) / 180);
    perto(s(angulo(F, C, B)) / s(angulo(A, C, F)), Math.SQRT2 / 2, "razão dos senos");
    const q = quadro([0, 10, -1.5, A[1]], { alto: 360, borda: 28 });
    q.poli([A, B, C]);
    q.seg(A, D); q.seg(B, E); q.seg(C, F);
    q.ponto(P);
    nomes(q, [[A, "*A*", "c"], [B, "*B*", "be"], [C, "*C*", "bd"], [D, "*D*", "b"], [E, "*E*", "cd"], [F, "*F*", "ce"]]);
    q.ang(B, A, D, "30°", "dado", 46);
    q.ang(D, A, C, "30°", "dado", 56);
    q.ang(C, B, E, "30°", "dado", 52);
    q.ang(E, B, A, "45°", "dado", 24);
    q.ang(F, C, B, "*α*", "pede", 66);
    q.ang(A, C, F, "*β*", "pede", 56);
    q.txt([5, -1.5], "sen *α* / sen *β* = ?", "m", "pergunta");
    q.txt([5, -1.5], "sen *α* / sen *β* = √2/2", "m", "sol");
    return q.pronta("Triângulo ABC com três cevianas concorrentes, ângulos de 30° e 30° em A, de 45° e 30° em B e os ângulos alfa e beta em C.");
  },
  "LEMA-0005": () => {
    const A = [0, 0], B = [21, 0], C = [15, 8], D = [6, 8];
    perto(dist(C, D), 9, "CD"); perto(dist(B, C), 10, "BC"); perto(dist(A, D), 10, "AD"); perto(dist(A, C), 17, "diagonal");
    const q = quadro([0, 21, 0, 8]);
    q.poli([A, B, C, D]);
    q.seg(A, C, "pede");
    nomes(q, [[A, "*A*", "be"], [B, "*B*", "bd"], [C, "*C*", "cd"], [D, "*D*", "ce"]]);
    q.cota(A, B, "21", C);
    q.cota(D, C, "9", A);
    q.cota(B, C, "10", A);
    q.cota(A, D, "10", B);
    q.txt(meio(A, C, 0.55), "*d* = ?", "bd", "pergunta");
    q.txt(meio(A, C, 0.55), "17", "bd", "sol");
    q.seg(B, D, "sol", "tracejo");
    return q.pronta("Trapézio isósceles ABCD com bases 21 e 9, lados iguais a 10 e a diagonal AC destacada.");
  },
  "LEMA-0006": () => {
    const B = [0, 0], C = [7, 0], A = terceiro(B, C, 7, 7), P = terceiro(C, B, 5, 3), O = circuncentro(A, B, C), R = dist(O, A);
    perto(dist(P, B), 3, "PB"); perto(dist(P, C), 5, "PC"); perto(dist(P, O), R, "P no círculo"); perto(dist(P, A), 8, "PA");
    const q = quadro([O[0] - R, O[0] + R, O[1] - R, O[1] + R], { alto: 300 });
    q.circ(O, R);
    q.poli([A, B, C]);
    q.seg(P, B); q.seg(P, C);
    q.seg(P, A, "pede");
    q.ponto(P);
    nomes(q, [[A, "*A*", "c"], [B, "*B*", "be"], [C, "*C*", "bd"], [P, "*P*", "b"]]);
    q.cota(B, P, "3", C, "dado", 18);
    q.cota(P, C, "5", B);
    q.txt(meio(A, P, 0.45), "*x* = ?", "d", "pergunta");
    q.txt(meio(A, P, 0.45), "8", "d", "sol");
    return q.pronta("Triângulo equilátero ABC inscrito, com o ponto P no arco menor BC ligado a A, B e C, PB igual a 3 e PC igual a 5.");
  },
  "LEMA-0007": () => {
    const r = 7, d = Math.sqrt(144 + r * r), P = [0, 0], O = [d, 0];
    const psi = (Math.asin(r / d) * 180) / Math.PI, phi = (Math.asin(Math.sqrt(r * r - 25) / d) * 180) / Math.PI;
    const T = polar(P, 12, psi), A = polar(P, 8, -phi), B = polar(P, 18, -phi);
    perto(dist(T, O), r, "T no círculo"); perto(angulo(P, T, O), 90, "tangente");
    perto(dist(A, O), r, "A no círculo"); perto(dist(B, O), r, "B no círculo"); perto(dist(A, B), 10, "AB");
    const q = quadro([0, d + r, -r, r]);
    q.circ(O, r);
    q.seg(P, T); q.seg(P, B);
    q.seg(A, B, "pede");
    [P, T, A, B].forEach((p) => q.ponto(p));
    nomes(q, [[P, "*P*", "e"], [T, "*T*", "c"], [A, "*A*", "be"], [B, "*B*", "bd"]]);
    q.cota(P, T, "12", O);
    q.cota(P, A, "8", O);
    q.cota(A, B, "?", O, "pergunta", -17);
    q.cota(A, B, "10", O, "sol", -17);
    return q.pronta("Ponto P externo a uma circunferência, com a tangente PT igual a 12 e a secante que passa por A e B, com PA igual a 8.");
  },
  "LEMA-0008": () => {
    const O1 = [0, 4], O2 = [12, 9], T1 = [0, 0], T2 = [12, 0];
    perto(dist(O1, O2), 13, "tangentes externas"); perto(dist(T1, T2), 12, "distância");
    const q = quadro([-5, 21, 0, 18]);
    q.seg([-5, 0], [21, 0]);
    q.circ(O1, 4); q.circ(O2, 9);
    q.ponto(O1); q.ponto(O2);
    q.seg(O1, [-4, 4]); q.txt([-2, 4], "4", "c");
    q.seg(O2, [21, 9]); q.txt([16.5, 9], "9", "c");
    q.seg(T1, T2, "pede");
    q.ponto(T1, "pede"); q.ponto(T2, "pede");
    q.txt([6, 0], "*d* = ?", "b", "pergunta");
    q.txt([6, 0], "12", "b", "sol");
    q.seg(O1, T1, "sol", "tracejo"); q.seg(O2, T2, "sol", "tracejo");
    q.seg(O1, O2, "sol"); q.seg(O1, [12, 4], "sol", "tracejo");
    q.reto(O1, [12, 4], O2, "sol");
    q.txt([8, 4], "12", "b", "sol");
    q.txt([12, 6.5], "5", "d", "sol");
    q.txt(meio(O1, O2), "13", "ce", "sol");
    return q.pronta("Duas circunferências de raios 4 e 9, tangentes entre si e apoiadas na mesma reta, com os pontos de tangência na reta.");
  },
  "LEMA-0009": () => {
    const A = [-3, 0], B = [3, 0], C = [0, 4], S = [0, 1.6], r = 0.4;
    perto(dist(A, B), 6, "3+3"); perto(dist(A, C), 5, "3+2"); perto(dist(B, C), 5, "3+2");
    perto(dist(S, A), 3 + r, "toca o 1"); perto(dist(S, B), 3 + r, "toca o 2"); perto(dist(S, C), 2 + r, "toca o 3");
    const q = quadro([-6, 6, -3, 6], { alto: 300, borda: 16 });
    q.circ(A, 3); q.circ(B, 3); q.circ(C, 2);
    q.ponto(A); q.ponto(B); q.ponto(C);
    q.seg(A, [-6, 0]); q.txt([-4.5, 0], "3", "c");
    q.seg(B, [6, 0]); q.txt([4.5, 0], "3", "c");
    q.seg(C, [0, 6]); q.txt([0, 5], "2", "d");
    q.circ(S, r, "pede");
    q.seg([0.4, 1.8], [3, 4.2], "pede", "fino");
    q.txt([3, 4.2], "*r* = ?", "cd", "pergunta");
    q.txt([3, 4.2], "*r* = 2/5", "cd", "sol");
    q.disco(S, r, "sol");
    q.poli([A, B, C], "sol", "tracejo");
    return q.pronta("Três círculos tangentes dois a dois, de raios 3, 3 e 2, com um pequeno círculo de raio r no vão entre eles.");
  },
  "LEMA-0010": () => {
    const B = [0, 0], C = [7, 0], A = terceiro(B, C, 3, 8), O = circuncentro(A, B, C), R = dist(O, A), I = incentro(A, B, C), M = outro(O, A, I);
    perto(dist(A, B), 3, "AB"); perto(dist(A, C), 8, "AC"); perto(dist(M, O), R, "M no círculo");
    perto(dist(M, I), (7 * Math.sqrt(3)) / 3, "MI");
    const q = quadro([O[0] - R, O[0] + R, O[1] - R, O[1] + R], { alto: 320 });
    q.circ(O, R);
    q.poli([A, B, C]);
    q.seg(A, I);
    q.seg(I, M, "pede");
    q.ang(B, A, I, "", "dado", 22); q.ang(I, A, C, "", "dado", 26);
    q.ponto(I); q.ponto(M);
    nomes(q, [[A, "*A*", "ce"], [B, "*B*", "e"], [C, "*C*", "d"], [I, "*I*", "e"], [M, "*M*", "b"]]);
    q.cota(A, B, "3", C, "dado", 19);
    q.cota(A, C, "8", B, "dado", 15, 0.55);
    q.cota(B, C, "7", A, "dado", 15, 0.7);
    q.txt(meio(I, M, 0.7), "?", "d", "pergunta");
    q.txt(meio(I, M, 0.7), "*x*", "d", "sol");
    q.seg(M, B, "sol"); q.seg(M, C, "sol");
    q.igual(M, B, 1, "sol"); q.igual(M, C, 1, "sol"); q.igual(M, I, 1, "sol");
    q.txt([O[0], O[1] + R * 0.55], "*x* = 7√3/3", "m", "sol");
    return q.pronta("Triângulo ABC de lados 3, 8 e 7 inscrito, com a bissetriz de A passando pelo incentro I até o ponto M da circunferência.");
  },
  "LEMA-0011": () => {
    const O = [0, 0], R = 8, r = 3, I = polar(O, 4, 250), A = polar(O, R, 105);
    const meia = (Math.asin(r / dist(A, I)) * 180) / Math.PI, dir = graus(A, I);
    const B = outro(O, A, polar(A, 1, dir - meia)), C = outro(O, A, polar(A, 1, dir + meia));
    const T = pe(I, B, C);
    perto(dist(I, T), r, "BC tangente ao incírculo"); perto(dist(I, pe(I, A, B)), r, "AB tangente");
    perto(dist(circuncentro(A, B, C), O), 0, "circuncentro"); perto(dist(incentro(A, B, C), O), 4, "distância OI");
    const q = quadro([-8, 8, -8, 8], { alto: 320 });
    q.circ(O, R); q.poli([A, B, C]); q.circ(I, r);
    const V = polar(O, R, 25);
    q.seg(O, V); q.txt(meio(O, V), "*R* = 8", "c", "dado", -4, -4);
    const U = pe(I, A, C);
    q.seg(I, U); q.txt(meio(I, U), "3", "c");
    q.seg(O, I, "pede");
    q.ponto(O); q.ponto(I);
    nomes(q, [[I, "*I*", "b"]]);
    q.txt(O, "*O*", "ce", "dado", -1, 0);
    q.txt(meio(O, I), "?", "e", "pergunta");
    q.txt(meio(O, I), "4", "e", "sol");
    return q.pronta("Triângulo inscrito numa circunferência de raio 8, com círculo inscrito de raio 3 e o segmento que liga os centros O e I.");
  },
  "LEMA-0012": () => {
    const A = [0, 0], B = [6, 0], C = [2, 4], H = [2, 2], O = [3, 1], G = [8 / 3, 4 / 3];
    perto(dist(circuncentro(A, B, C), O), 0, "O"); perto(angulo(B, encontro(A, H, B, C), A), 90, "H");
    perto(dist(vezes(mais(mais(A, B), C), 1 / 3), G), 0, "G"); perto(dist(H, G), 2 * dist(G, O), "HG = 2GO");
    const q = quadro([-0.3, 6.6, -1.2, 4.4], { alto: 310 });
    q.eixos([-0.3, 6.5], [-0.6, 4.4]);
    q.poli([A, B, C]);
    q.ponto(H); q.ponto(O);
    nomes(q, [[A, "*A*", "be"], [B, "*B*(6, 0)", "b"], [C, "*C*(2, 4)", "cd"]]);
    q.txt(H, "*H*(2, 2)", "cd", "dado", -2, -2);
    q.txt(O, "*O*(3, 1)", "b", "dado", 8, -2);
    q.seg(H, O, "sol");
    q.ponto(G, "sol");
    q.txt(G, "*G*", "e", "sol", 2, 6);
    q.txt([3, -1.2], "*G*(8/3, 4/3)", "m", "sol");
    return q.pronta("Triângulo de vértices A na origem, B em (6, 0) e C em (2, 4), com o ortocentro H e o circuncentro O marcados.");
  },
  "LEMA-0013": () => {
    const B = [0, 0], C = [14, 0], A = [5, 12], Ma = meio(B, C), Mb = meio(A, C), Mc = meio(A, B), N = circuncentro(Ma, Mb, Mc), R = dist(N, Ma);
    perto(dist(A, B), 13, "AB"); perto(dist(A, C), 15, "AC"); perto(R, 65 / 16, "raio");
    const q = quadro([0, 14, -0.3, 12], { alto: 300 });
    q.poli([A, B, C]);
    q.circ(N, R, "pede");
    [Ma, Mb, Mc].forEach((p) => q.ponto(p));
    q.igual(B, Ma, 1); q.igual(Ma, C, 1); q.igual(C, Mb, 2); q.igual(Mb, A, 2); q.igual(A, Mc, 3); q.igual(Mc, B, 3);
    q.cota(A, B, "13", C, "dado", 18, 0.7);
    q.cota(A, C, "15", B, "dado", 18, 0.3);
    q.cota(B, C, "14", A, "dado", 20, 0.7);
    q.ponto(N, "pede");
    q.seg(N, Mb, "pede");
    q.txt(meio(N, Mb), "?", "c", "pergunta", -4, -2);
    q.txt([11.6, 10], "*R* = 65/16", "m", "sol");
    q.poli([Ma, Mb, Mc], "sol", "tracejo");
    return q.pronta("Triângulo de lados 13, 14 e 15 com a circunferência que passa pelos pontos médios dos três lados.");
  },
  "LEMA-0014": () => {
    const B = [0, 0], C = [6, 0], A = [2, 4], H = [2, 2], O = [3, 1], H2 = [2, -2], R = Math.sqrt(10);
    perto(dist(circuncentro(A, B, C), O), 0, "O"); perto(dist(H2, O), R, "simétrico no círculo"); perto(dist(B, O), R, "B no círculo");
    perto(dist(H2, pe(H, B, C)), dist(H, pe(H, B, C)), "simetria");
    const q = quadro([O[0] - R, 7.6, O[1] - R, O[1] + R], { alto: 290, borda: 28 });
    q.eixos([O[0] - R, 7.4], [O[1] - R, O[1] + R]);
    q.poli([A, B, C]);
    q.ponto(H);
    nomes(q, [[A, "*A*(2, 4)", "c"], [B, "*B*", "be"], [C, "*C*(6, 0)", "bd"]]);
    q.txt(H, "*H*(2, 2)", "d", "dado", -2, -4);
    q.circ(O, R, "sol");
    q.seg(H, H2, "sol", "tracejo");
    q.ponto(O, "sol"); q.txt(O, "(3, 1)", "d", "sol");
    q.ponto(H2, "sol"); q.txt(H2, "(2, −2)", "bd", "sol", 0, -2);
    return q.pronta("Triângulo de vértices B na origem, C em (6, 0) e A em (2, 4), com o ortocentro H em (2, 2).");
  },
  "LEMA-0015": () => {
    const A = [0, 0], B = [8, 0], C = [0, 6], P = [9, 3], O = [4, 3], X = [9, 0], Y = [0, 3], Z = [36 / 5, 3 / 5];
    perto(dist(P, O), 5, "P no círculo"); perto(dist(A, O), 5, "A no círculo");
    perto(dist(pe(P, A, B), X), 0, "pé em AB"); perto(dist(pe(P, A, C), Y), 0, "pé em AC"); perto(dist(pe(P, B, C), Z), 0, "pé em BC");
    perto(cruz(X, Y, Z), 0, "reta de Simson");
    const q = quadro([-1.6, 10.6, -2, 8], { alto: 340, borda: 24 });
    q.circ(O, 5);
    q.poli([A, B, C]);
    q.seg(B, X, "dado", "tracejo");
    q.seg(P, X, "dado", "tracejo"); q.seg(P, Y, "dado", "tracejo");
    q.reto(P, X, B); q.reto(P, Y, C);
    [P, X, Y].forEach((p) => q.ponto(p));
    nomes(q, [[A, "*A*", "be"], [B, "*B*", "b"], [C, "*C*", "ce"]]);
    q.txt(P, "*P*(9, 3)", "cd", "dado", -4, -2);
    q.txt(X, "(9, 0)", "bd", "dado", -10, 2);
    q.txt(Y, "(0, 3)", "cd", "dado", 12, 0);
    q.seg(P, Z, "pede", "tracejo");
    q.reto(P, Z, C, "pede");
    q.ponto(Z, "pede");
    q.txt(Z, "?", "e", "pergunta", -2, 4);
    q.seg(Y, X, "sol");
    q.seg(Z, [4.9, -0.2], "sol", "fino");
    q.txt([3.9, 0], "(36/5, 3/5)", "b", "sol");
    return q.pronta("Triângulo retângulo ABC inscrito, com o ponto P na circunferência e as perpendiculares de P aos três lados.");
  },
  "LEMA-0016": () => {
    const lados = [7, 4, 5, 6];
    let lo = 3.5, hi = 20;
    for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (lados.reduce((t, l) => t + 2 * Math.asin(l / (2 * m)), 0) > 2 * Math.PI) lo = m; else hi = m; }
    const R = lo, O = [0, 0];
    let t = -90 - (Math.asin(7 / (2 * R)) * 180) / Math.PI;
    const V = lados.map((l) => { const p = polar(O, R, t); t += (2 * Math.asin(l / (2 * R)) * 180) / Math.PI; return p; });
    V.forEach((p, i) => perto(dist(p, V[(i + 1) % 4]), lados[i], `lado ${lados[i]}`));
    perto(area(V), 2 * Math.sqrt(210), "área");
    const q = quadro([-R, R, -R, R], { alto: 300 });
    q.regiao(V);
    q.circ(O, R);
    q.poli(V);
    V.forEach((p, i) => q.cota(p, V[(i + 1) % 4], String(lados[i]), O, "dado", -17));
    q.txt(O, "*S* = ?", "m", "pergunta");
    q.txt(O, "*S* = 2√{210}", "m", "sol");
    return q.pronta("Quadrilátero de lados 4, 5, 6 e 7 inscrito numa circunferência.");
  },
  "LEMA-0017": () => {
    const B = [0, 0], C = [10, 0], A = terceiro(B, C, 12, 8), D = [6, 0];
    perto(dist(A, B), 12, "AB"); perto(dist(A, C), 8, "AC"); perto(angulo(B, A, D), angulo(D, A, C), "bissetriz"); perto(dist(A, D), 6 * Math.SQRT2, "AD");
    const q = quadro([0, 10, 0, A[1]], { alto: 300 });
    q.poli([A, B, C]);
    q.seg(A, D, "pede");
    q.ang(B, A, D, "", "dado", 30); q.ang(D, A, C, "", "dado", 35);
    q.ponto(D);
    nomes(q, [[A, "*A*", "c"], [B, "*B*", "be"], [C, "*C*", "bd"], [D, "*D*", "b"]]);
    q.cota(A, B, "12", C);
    q.cota(A, C, "8", B);
    q.cota(B, C, "10", A, "dado", 23, 0.45);
    q.txt(meio(A, D, 0.55), "?", "e", "pergunta");
    q.txt(meio(A, D, 0.55), "6√2", "e", "sol");
    q.cota(B, D, "6", A, "sol");
    q.cota(D, C, "4", A, "sol");
    return q.pronta("Triângulo ABC de lados 12, 8 e 10 com a bissetriz interna AD.");
  },
  "LEMA-0018": () => {
    const B = [0, 0], C = [14, 0], A = [5, 12], O = circuncentro(A, B, C), R = dist(O, A);
    const lados = [[B, C], [C, A], [A, B]], pes = lados.map(([a, b]) => pe(O, a, b));
    perto(dist(A, B), 13, "AB"); perto(dist(A, C), 15, "AC"); perto(pes.reduce((t, p) => t + dist(O, p), 0), 97 / 8, "soma");
    const q = quadro([O[0] - R, O[0] + R, O[1] - R, O[1] + R], { alto: 320, borda: 24 });
    q.circ(O, R);
    q.poli([A, B, C]);
    pes.forEach((p, i) => { q.seg(O, p, "pede"); q.reto(O, p, lados[i][1], "pede"); });
    q.ponto(O); q.txt(O, "*O*", "bd", "dado", 2, -2);
    q.cota(A, B, "13", C, "dado", 14, 0.3);
    q.cota(A, C, "15", B, "dado", 14, 0.3);
    q.cota(B, C, "14", A, "dado", 16, 0.7);
    q.txt([O[0], O[1] - R], "soma = ?", "c", "pergunta", 0, -10);
    q.txt([O[0], O[1] - R], "soma = 97/8", "c", "sol", 0, -12);
    q.seg(O, B, "sol", "tracejo");
    q.txt(meio(O, B), "*R*", "c", "sol", -4, 0);
    return q.pronta("Triângulo de lados 13, 14 e 15 inscrito, com as perpendiculares do circuncentro O aos três lados.");
  },
  "LEMA-0019": () => {
    const P = [-4, 0], Q = [4, 0], M = [0, 0], O = [0, 1.8], R = dist(O, P), X = [-4 + 4 / 3, 0];
    const A = polar(O, R, 128), D = outro(O, A, X), B = outro(O, A, M), C = outro(O, D, M), Y = encontro(B, C, P, Q);
    perto(dist(P, Q), 8, "PQ"); perto(dist(P, X), 4 / 3, "PX"); perto(dist(X, Y), 16 / 3, "XY");
    [A, B, C, D].forEach((p, i) => perto(dist(p, O), R, `ponto ${i} no círculo`));
    const q = quadro([-R, R, O[1] - R, O[1] + R], { alto: 320, borda: 28 });
    q.circ(O, R);
    q.seg(P, Q); q.seg(A, B); q.seg(C, D); q.seg(A, D); q.seg(B, C);
    q.seg(X, Y, "pede", "grosso");
    [M, X, Y].forEach((p) => q.ponto(p));
    const fora = (p, t) => { const g = graus(O, p); q.txt(p, t, Math.abs(g) < 90 ? (g > 0 ? "cd" : "bd") : g > 0 ? "ce" : "be"); };
    fora(A, "*A*"); fora(B, "*B*"); fora(C, "*C*"); fora(D, "*D*");
    q.txt(P, "*P*", "e"); q.txt(Q, "*Q*", "d");
    q.txt(M, "*M*", "b", "dado", 0, 14);
    q.txt(X, "*X*", "cd", "dado", 0, 0); q.txt(Y, "*Y*", "cd", "dado", 4, 0);
    q.txt(meio(P, X), "4/3", "c", "dado", 0, 3);
    q.txt([0, O[1] - R], "*PQ* = 8", "b", "dado", 0, -2);
    q.txt([0, O[1] + R], "*XY* = ?", "c", "pergunta");
    q.txt([0, O[1] + R], "*XY* = 16/3", "c", "sol");
    return q.pronta("Circunferência com a corda PQ de ponto médio M, por onde passam as cordas AB e CD; AD e BC cortam PQ em X e Y.");
  },
  "LEMA-0020": () => {
    const O1 = [0, 0], O2 = [10, 0], T = [7, 0];
    perto(dist(O1, T), 7, "raio 7"); perto(dist(O2, T), 3, "raio 3"); perto(7 ** 2 - 49, (7 - 10) ** 2 - 9, "potências iguais");
    const q = quadro([-13, 20, -8, 9], { alto: 300, borda: 26 });
    q.eixos([-8, 14], [-8, 9]);
    q.circ(O1, 7); q.circ(O2, 3);
    q.ponto(O2);
    q.txt([-4, 7], "*x*² + *y*² = 49", "ce", "dado", 10, -8);
    q.txt([13.8, -6], "(*x* − 10)² + *y*² = 9", "m", "dado");
    q.seg([7, -4.5], [7, 8], "sol");
    q.txt([7, 8], "*x* = 7", "d", "sol");
    return q.pronta("Circunferência de centro na origem e raio 7 e circunferência de centro (10, 0) e raio 3 no plano cartesiano.");
  },
  "LEMA-0021": () => {
    const A = [0, 0], C = [5, 0], B = terceiro(A, C, 8, 6), F = meio(A, B, 2 / 8), D = meio(B, C, 4 / 6), E = encontro(F, D, A, C);
    perto(dist(A, B), 8, "AB"); perto(dist(B, C), 6, "BC"); perto(dist(A, F), 2, "AF"); perto(dist(B, D), 4, "BD");
    perto(dist(A, E), 10, "AE"); perto(dist(C, E), 15, "E além de A");
    const q = quadro([-10, 5.6, 0, B[1]]);
    q.poli([A, B, C]);
    q.seg(E, A, "dado", "tracejo");
    q.seg(E, D);
    [D, E, F].forEach((p) => q.ponto(p));
    nomes(q, [[A, "*A*", "b"], [B, "*B*", "c"], [C, "*C*", "bd"], [D, "*D*", "d"], [E, "*E*", "be"], [F, "*F*", "ce"]]);
    q.cota(A, F, "2", E, "dado", 14);
    q.cota(F, B, "6", C);
    q.cota(B, D, "4", A);
    q.cota(D, C, "2", A);
    q.cota(A, C, "5", B);
    q.seg(E, A, "pede", "tracejo");
    q.cota(E, A, "?", B, "pergunta");
    q.cota(E, A, "10", B, "sol");
    return q.pronta("Triângulo ABC cortado por uma reta que passa por F em AB, por D em BC e pelo ponto E no prolongamento de CA.");
  },
  "LEMA-0023": () => {
    const B = [0, 0], C = [12, 0], A = [6, 8], D = [3, 0];
    perto(dist(A, B), 10, "AB"); perto(dist(A, C), 10, "AC"); perto(dist(A, D), Math.sqrt(73), "AD");
    const q = quadro([0, 12, 0, 8]);
    q.poli([A, B, C]);
    q.seg(A, D, "pede");
    q.ponto(D);
    nomes(q, [[A, "*A*", "c"], [B, "*B*", "be"], [C, "*C*", "bd"], [D, "*D*", "b"]]);
    q.cota(A, B, "10", C);
    q.cota(A, C, "10", B);
    q.cota(B, D, "3", A);
    q.cota(B, C, "12", A, "dado", 23);
    q.txt(meio(A, D), "?", "d", "pergunta");
    q.txt(meio(A, D), "√{73}", "d", "sol");
    return q.pronta("Triângulo isósceles com AB e AC iguais a 10, base BC igual a 12 e o ponto D da base a 3 de B.");
  },
  "LEMA-0024": () => {
    const B = [0, 0], C = [8, 0], A = terceiro(B, C, 9, 7), M = meio(B, C);
    perto(dist(A, B), 9, "AB"); perto(dist(A, C), 7, "AC"); perto(dist(A, M), 7, "mediana");
    const q = quadro([0, 8, 0, A[1]], { alto: 300 });
    q.poli([A, B, C]);
    q.seg(A, M, "pede");
    q.ponto(M);
    q.igual(B, M); q.igual(M, C);
    nomes(q, [[A, "*A*", "c"], [B, "*B*", "be"], [C, "*C*", "bd"]]);
    q.cota(A, B, "9", C);
    q.cota(A, C, "7", B);
    q.cota(B, C, "8", A, "dado", 22);
    q.txt(meio(A, M), "?", "e", "pergunta");
    q.txt(meio(A, M), "7", "e", "sol");
    return q.pronta("Triângulo ABC de lados 9, 7 e 8 com a mediana traçada de A ao ponto médio de BC.");
  },
  "LEMA-0025": () => {
    const B = [0, 0], C = [20, 0], A = terceiro(B, C, 15, 10), D = [12, 0];
    perto(dist(A, B), 15, "AB"); perto(dist(A, C), 10, "AC"); perto(angulo(B, A, D), angulo(D, A, C), "bissetriz"); perto(dist(A, D), 3 * Math.sqrt(6), "AD");
    const q = quadro([0, 20, 0, A[1]]);
    q.poli([A, B, C]);
    q.seg(A, D, "pede");
    q.ang(B, A, D, "", "dado", 20); q.ang(D, A, C, "", "dado", 24);
    q.ponto(D);
    nomes(q, [[A, "*A*", "c"], [B, "*B*", "be"], [C, "*C*", "bd"], [D, "*D*", "b"]]);
    q.cota(A, B, "15", C);
    q.cota(A, C, "10", B);
    q.cota(B, C, "20", A, "dado", 23, 0.45);
    q.txt(meio(A, D, 0.65), "?", "e", "pergunta");
    q.txt(meio(A, D, 0.65), "3√6", "e", "sol");
    q.cota(B, D, "12", A, "sol");
    q.cota(D, C, "8", A, "sol");
    return q.pronta("Triângulo ABC de lados 15, 10 e 20 com a bissetriz interna AD.");
  },
};

export const semFigura = {
  "LEMA-2622": "leitura dos coeficientes e produto escalar; projeção 3D não preservaria o ângulo reto nem a escala",
};
