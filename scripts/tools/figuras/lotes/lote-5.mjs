import { quadro, perto, dist, angulo, area, terceiro, meio, mais, menos, vezes, polar, pe, encontro, circuncentro, incentro } from "../desenho.mjs";

const medio = (a, b, c) => vezes(mais(mais(a, b), c), 1 / 3);
const caixa = (ps, m = 0) => [Math.min(...ps.map((p) => p[0])) - m, Math.max(...ps.map((p) => p[0])) + m, Math.min(...ps.map((p) => p[1])) - m, Math.max(...ps.map((p) => p[1])) + m];
// pontos extremos de um círculo, para caber no quadro
const bordas = (o, r) => [[o[0] - r, o[1]], [o[0] + r, o[1]], [o[0], o[1] - r], [o[0], o[1] + r]];
const inraio = (a, b, c) => (2 * area([a, b, c])) / (dist(a, b) + dist(b, c) + dist(c, a));
// triângulo pelos lados, com BC na base: a = |BC|, b = |CA|, c = |AB|
const lados = (a, b, c) => { const B = [0, 0], C = [a, 0]; return [terceiro(B, C, c, b), B, C]; };

export default {
  "LEMA-0053": () => {
    const G = [0, 0], A = [0, 6], B = [-8, 0], C = [8, -6];
    const D = meio(B, C), E = meio(C, A), F = meio(A, B);
    perto(dist(A, D), 9, "mediana A");
    perto(dist(B, E), 12, "mediana B");
    perto(dist(C, F), 15, "mediana C");
    perto(area([A, B, C]), 72, "área");
    const q = quadro(caixa([A, B, C]));
    q.regiao([A, B, C], "sol");
    q.poli([A, B, C]);
    q.seg(A, D, "dado", "fino");
    q.seg(B, E, "dado", "fino");
    q.seg(C, F, "dado", "fino");
    q.txt(meio(A, D, 0.3), "9", "e");
    q.txt(meio(B, E, 0.28), "12", "c", "dado", 0, -1);
    q.txt(meio(C, F, 0.42), "15", "cd", "dado", -2, 0);
    q.txt([-1, -5.2], "área = ?", "m", "pergunta");
    q.reto(A, G, B, "sol");
    q.ponto(G, "sol");
    q.txt([-1, -5.2], "área = 72", "m", "sol");
    return q.pronta("Triângulo com as três medianas desenhadas, de comprimentos 9, 12 e 15.");
  },
  "LEMA-0054": () => {
    const [A, B, C] = lados(10, 12, 8);
    const D = [2, 0], E = [32 / 5, 0];
    perto(dist(A, B), 8, "AB");
    perto(dist(A, C), 12, "AC");
    perto(angulo(B, A, D), angulo(E, A, C), "isogonais");
    perto(dist(B, E), 32 / 5, "BE");
    const q = quadro([0, 10, -1.3, A[1]]);
    q.poli([A, B, C]);
    q.seg(A, D);
    q.seg(A, E);
    q.ang(B, A, D, "", "dado", 34);
    q.ang(E, A, C, "", "dado", 40);
    q.txt(A, "*A*", "c");
    q.txt(B, "*B*", "be");
    q.txt(C, "*C*", "bd");
    q.txt(D, "*D*", "b");
    q.txt(E, "*E*", "b");
    q.cota(A, B, "8", C);
    q.cota(A, C, "12", B);
    q.txt([1, 0], "2", "c");
    q.seg([0, -1.1], [6.4, -1.1], "pede", "fino");
    q.seg([0, -0.9], [0, -1.3], "pede", "fino");
    q.seg([6.4, -0.9], [6.4, -1.3], "pede", "fino");
    q.txt([3.2, -1.1], "*BE* = ?", "b", "pergunta", 0, -2);
    q.txt([3.2, -1.1], "*BE* = 32/5", "b", "sol", 0, -2);
    q.txt([8, A[1]], "*BC* = 10", "m");
    return q.pronta("Triângulo ABC com AB igual a 8, AC igual a 12, BC igual a 10 e as cevianas AD e AE, que fazem ângulos iguais com os lados AB e AC.");
  },
  "LEMA-0056": () => {
    const [A, B, C] = lados(7, 3, 5);
    const D = [(7 * 5) / 8, 0];
    perto(dist(C, A), 3, "b");
    perto(dist(A, B), 5, "c");
    perto(angulo(B, A, D), angulo(D, A, C), "bissetriz");
    perto(dist(A, D), 15 / 8, "la");
    const q = quadro([0, 7, 0, A[1]]);
    q.poli([A, B, C]);
    q.seg(A, D, "pede");
    q.ang(B, A, D, "", "dado", 20);
    q.ang(D, A, C, "", "dado", 24);
    q.cota(B, C, "7", A);
    q.cota(A, C, "3", B);
    q.cota(A, B, "5", C);
    q.txt(meio(A, D, 0.65), "*x* = ?", "e", "pergunta");
    q.txt(meio(A, D, 0.65), "15/8", "e", "sol");
    return q.pronta("Triângulo de lados 7, 3 e 5 com a bissetriz interna que chega ao lado 7.");
  },
  "LEMA-0057": () => {
    const [A, B, C] = lados(7, 5, 3);
    const E = [-21 / 2, 0], F = meio(B, A, 2.1), G = meio(E, A, 1.18);
    perto(dist(A, B), 3, "AB");
    perto(dist(A, C), 5, "AC");
    perto(angulo(F, A, G), angulo(G, A, C), "bissetriz externa");
    perto(dist(A, E), (15 * Math.sqrt(3)) / 2, "comprimento");
    const q = quadro([-10.5, 7, -0.6, F[1]], { borda: 28 });
    q.poli([A, B, C]);
    q.seg(E, B, "dado", "tracejo");
    q.seg(A, F, "dado", "tracejo");
    q.seg(A, E, "pede");
    q.seg(A, G, "pede", "fino");
    q.ang(F, A, G, "", "dado", 17);
    q.ang(G, A, C, "", "dado", 21);
    q.txt(A, "*A*", "ce", "dado", -3, 0);
    q.txt(B, "*B*", "b");
    q.txt(C, "*C*", "b");
    q.cota(B, C, "7", A);
    q.cota(A, C, "5", B);
    q.txt(meio(A, B), "3", "e", "dado", 1, -4);
    q.txt(meio(E, A), "*x* = ?", "c", "pergunta", -10, -4);
    q.txt(meio(E, A), "15√3/2", "c", "sol", -10, -4);
    return q.pronta("Triângulo ABC de lados AB 3, AC 5 e BC 7, com a bissetriz externa do ângulo A prolongada até a reta BC.");
  },
  "LEMA-0058": () => {
    const [A, B, C] = lados(6, 5, 7);
    const M = [3, 0];
    perto(dist(B, C), 6, "a");
    perto(dist(C, A), 5, "b");
    perto(dist(A, B), 7, "c");
    perto(dist(A, M), 2 * Math.sqrt(7), "mediana");
    const q = quadro([0, 6, 0, A[1]]);
    q.poli([A, B, C]);
    q.seg(A, M, "pede");
    q.igual(B, M);
    q.igual(M, C);
    q.cota(B, C, "6", A, "dado", 17);
    q.cota(A, C, "5", B);
    q.cota(A, B, "7", C);
    q.txt(meio(A, M), "*x* = ?", "e", "pergunta");
    q.txt(meio(A, M), "2√7", "e", "sol");
    return q.pronta("Triângulo de lados 6, 5 e 7 com a mediana que chega ao lado 6.");
  },
  "LEMA-0059": () => {
    const [A, B, C] = lados(7, 6, 5);
    const D = meio(B, C), E = meio(C, A), F = meio(A, B);
    perto(dist(A, D) ** 2 + dist(B, E) ** 2 + dist(C, F) ** 2, 165 / 2, "soma");
    const q = quadro([0, 7, -1, A[1]]);
    q.poli([A, B, C]);
    q.seg(A, D, "pede");
    q.seg(B, E, "pede");
    q.seg(C, F, "pede");
    q.cota(B, C, "7", A, "dado", 17, 0.3);
    q.cota(A, C, "6", B, "dado", 15, 0.3);
    q.cota(A, B, "5", C, "dado", 15, 0.3);
    q.txt([3.5, -0.9], "soma = 165/2", "m", "sol");
    return q.pronta("Triângulo de lados 5, 6 e 7 com as três medianas desenhadas.");
  },
  "LEMA-0060": () => {
    const B = [0, 0], C = [10, 0], A = [5, 12], D = [5, 0], G = medio(A, B, C);
    perto(dist(A, B), 13, "AB");
    perto(dist(A, C), 13, "AC");
    perto(dist(A, G), 8, "AG");
    perto(dist(G, D), 4, "GD");
    const q = quadro([0, 10, -2, 12]);
    q.poli([A, B, C]);
    q.seg(A, D, "pede");
    q.igual(B, D);
    q.igual(D, C);
    q.ponto(G, "pede");
    q.txt(A, "*A*", "c");
    q.txt(B, "*B*", "be");
    q.txt(C, "*C*", "bd");
    q.txt(D, "*D*", "b");
    q.txt(G, "*G*", "e");
    q.cota(A, B, "13", C);
    q.cota(A, C, "13", B);
    q.cota(B, C, "10", A, "dado", 37);
    q.txt(meio(A, G), "?", "d", "pergunta");
    q.txt(meio(G, D), "?", "d", "pergunta");
    q.txt(meio(A, G), "8", "d", "sol");
    q.txt(meio(G, D), "4", "d", "sol");
    q.reto(C, D, A, "sol");
    return q.pronta("Triângulo isósceles de lados 13, 13 e base 10, com D no meio da base e o baricentro G sobre o segmento AD.");
  },
  "LEMA-0061": () => {
    const A = [0, 0], B = [6, 0], C = [0, 9], P = [5, 7], G = medio(A, B, C);
    perto(dist(P, A) ** 2 + dist(P, B) ** 2 + dist(P, C) ** 2, 153, "soma");
    perto(dist(P, G), 5, "PG");
    const q = quadro([-1.2, 7.5, -1.2, 9.8]);
    q.eixos([-1.2, 7.3], [-1.2, 9.8]);
    q.poli([A, B, C]);
    q.seg(P, A, "pede", "fino");
    q.seg(P, B, "pede", "fino");
    q.seg(P, C, "pede", "fino");
    q.ponto(P);
    q.txt(A, "*A*", "be");
    q.txt(B, "*B*(6, 0)", "b", "dado", 8, 0);
    q.txt(C, "*C*(0, 9)", "d", "dado", 0, -8);
    q.txt(P, "*P*(5, 7)", "cd");
    q.seg(P, G, "sol");
    q.ponto(G, "sol");
    q.txt(G, "*G*", "e", "sol", 2, -5);
    q.txt(meio(G, P, 0.55), "5", "d", "sol", -2, 4);
    return q.pronta("Plano cartesiano com o triângulo de vértices A na origem, B em (6, 0) e C em (0, 9), e o ponto P em (5, 7) ligado aos três vértices.");
  },
  "LEMA-0062": () => {
    const B = [0, 0], C = [14, 0], A = [5, 12];
    const O = circuncentro(A, B, C), H = encontro(A, pe(A, B, C), B, pe(B, A, C));
    perto(dist(A, B), 13, "lado 13");
    perto(dist(A, C), 15, "lado 15");
    perto(dist(O, A), 65 / 8, "R");
    perto(dist(O, H), Math.sqrt(265) / 8, "OH");
    const q = quadro(caixa([...bordas(O, 65 / 8)]), { borda: 24 });
    q.poli([A, B, C]);
    q.seg(O, H, "pede", "grosso");
    q.ponto(O, "pede");
    q.ponto(H, "pede");
    q.txt(O, "*O*", "cd", "pede", -2, -2);
    q.txt(H, "*H*", "be", "pede", 2, -2);
    q.cota(B, C, "14", A, "dado", 16);
    q.cota(A, C, "15", B);
    q.cota(A, B, "13", C);
    q.txt(meio(O, H), "*OH* = ?", "c", "pergunta", 0, -22);
    q.txt(meio(O, H), "√{265}/8", "c", "sol", 0, -22);
    q.circ(O, 65 / 8, "sol", "tracejo");
    q.seg(O, C, "sol", "fino");
    q.txt(meio(O, C), "*R*", "c", "sol", 4, 0);
    return q.pronta("Triângulo de lados 13, 14 e 15 com o circuncentro O e o ortocentro H ligados por um segmento.");
  },
  "LEMA-0063": () => {
    const O = [0, 0], A = [5, 0], B = [3, 4], C = [-4, 3], G = medio(A, B, C), H = vezes(G, 3);
    for (const P of [A, B, C]) perto(dist(O, P), 5, "distância à origem");
    perto(H[0], 4, "H x");
    perto(H[1], 7, "H y");
    perto((H[0] - A[0]) * (C[0] - B[0]) + (H[1] - A[1]) * (C[1] - B[1]), 0, "AH é altura");
    const q = quadro([-6, 7.2, -5.4, 8], { borda: 20 });
    q.eixos([-6, 7.2], [-5.4, 8]);
    q.circ(O, 5, "dado", "apoio");
    q.poli([A, B, C]);
    q.ponto(A);
    q.ponto(B);
    q.ponto(C);
    q.txt(A, "*A*(5, 0)", "bd", "dado", -2, 2);
    q.txt(B, "*B*(3, 4)", "d", "dado", 0, -4);
    q.txt(C, "*C*(−4, 3)", "ce", "dado", 8, -4);
    q.txt([2.8, -6], "*H* = ?", "m", "pergunta", 20, -8);
    q.seg(O, H, "sol", "tracejo");
    q.ponto(O, "sol");
    q.ponto(G, "sol");
    q.ponto(H, "sol");
    q.txt(O, "*O*", "be", "sol");
    q.txt(G, "*G*", "d", "sol", 3, 5);
    q.txt(H, "*H*(4, 7)", "d", "sol");
    return q.pronta("Triângulo de vértices A (5, 0), B (3, 4) e C (−4, 3) inscrito na circunferência de raio 5 centrada na origem.");
  },
  "LEMA-0064": () => {
    const A = [0, 0], B = [8, 0], C = [2, 6], O = [4, 2], H = [2, 2], N = meio(O, H), R = Math.sqrt(5);
    perto(dist(circuncentro(A, B, C), O), 0, "circuncentro");
    perto(angulo(H, A, B) + angulo(A, B, C), 90, "AH é altura");
    perto(angulo(H, C, B) + angulo(C, B, A), 90, "CH é altura");
    for (const P of [meio(A, B), meio(B, C), meio(C, A), pe(C, A, B)]) perto(dist(N, P), R, "nove pontos");
    const q = quadro([0, 8, -0.4, 6]);
    q.poli([A, B, C]);
    q.ponto(O);
    q.ponto(H);
    q.txt(A, "*A*", "be");
    q.txt(B, "*B*", "bd");
    q.txt(C, "*C*", "c");
    q.txt(O, "*O*", "cd");
    q.txt(H, "*H*", "ce");
    q.circ(N, R, "sol");
    q.seg(H, O, "sol", "fino");
    q.ponto(N, "sol");
    q.txt(N, "*N*", "be", "sol", 2, -2);
    q.seg(N, meio(A, B), "sol", "tracejo");
    q.txt(meio(N, meio(A, B), 0.55), "√5", "d", "sol", -4, 0);
    return q.pronta("Triângulo ABC com o circuncentro O e o ortocentro H marcados no interior.");
  },
  "LEMA-0065": () => {
    const A = [0, 0], B = [4, 0], C = [0, 3], I = incentro(A, B, C), N = meio(circuncentro(A, B, C), A);
    perto(dist(B, C), 5, "hipotenusa");
    perto(inraio(A, B, C), 1, "r");
    perto(dist(N, meio(B, C)), 5 / 4, "R9");
    perto(dist(I, N), 1 / 4, "IN");
    const q = quadro([-0.3, 4, -0.6, 3]);
    q.poli([A, B, C]);
    q.reto(B, A, C);
    q.seg(I, N, "pede", "grosso");
    q.ponto(I, "pede");
    q.ponto(N, "pede");
    q.txt(I, "*I*", "c", "pede", 0, -1);
    q.txt(N, "*N*", "b", "pede", 0, 0);
    q.cota(A, B, "4", C, "dado", 20);
    q.cota(A, C, "3", B, "dado", 20);
    q.cota(B, C, "5", A);
    q.txt([2.9, 2.2], "*IN* = ?", "d", "pergunta");
    q.txt([2.9, 2.2], "*IN* = 1/4", "d", "sol");
    q.circ(I, 1, "sol", "fino");
    q.circ(N, 5 / 4, "sol", "tracejo");
    return q.pronta("Triângulo retângulo de lados 3, 4 e 5 com o incentro I e o centro N do círculo dos nove pontos.");
  },
  "LEMA-0066": () => {
    const O = [0, 0], a = Math.acos(7 / 25) * 180 / Math.PI;
    const A = polar(O, 25, 90), B = polar(O, 25, 270 - a), C = polar(O, 25, 270 + a), I = incentro(A, B, C);
    perto(Math.cos(angulo(B, A, C) * Math.PI / 180), 7 / 25, "cos A");
    perto(Math.cos(angulo(A, B, C) * Math.PI / 180), 3 / 5, "cos B");
    perto(Math.cos(angulo(A, C, B) * Math.PI / 180), 3 / 5, "cos C");
    perto(inraio(A, B, C), 12, "r");
    const q = quadro([-50, 25, -25, 25], { borda: 22 });
    q.circ(O, 25, "dado", "apoio");
    q.poli([A, B, C]);
    q.circ(I, 12, "pede");
    q.ponto(I, "pede");
    q.seg(I, pe(I, B, C), "pede", "fino");
    q.txt([0, 11], "*r* = ?", "m", "pergunta");
    q.txt([0, 11], "*r* = 12", "m", "sol");
    q.txt(A, "*A*", "c");
    q.txt(B, "*B*", "be");
    q.txt(C, "*C*", "bd");
    q.ang(B, A, C, "", "dado", 18);
    q.ang(A, B, C, "", "dado", 18);
    q.ang(A, C, B, "", "dado", 18);
    q.txt([-40, 23], "*R* = 25", "m");
    q.txt([-40, 16], "cos *A* = 7/25", "m");
    q.txt([-40, 10], "cos *B* = 3/5", "m");
    q.txt([-40, 4], "cos *C* = 3/5", "m");
    return q.pronta("Triângulo ABC inscrito em uma circunferência de raio 25, com cossenos dos ângulos dados e o círculo inscrito de raio r.");
  },
  "LEMA-0067": () => {
    const B = [0, 0], C = [10, 0], h = 5 * Math.sqrt(3), A = [5, h], y = h - 5;
    const P = [((2 + y / 2) * 2) / Math.sqrt(3), y], X = pe(P, A, B), Y = pe(P, A, C), Z = pe(P, B, C);
    perto(dist(A, B), 10, "lado");
    perto(dist(P, X), 2, "primeira distância");
    perto(dist(P, Y), 3, "segunda distância");
    perto(dist(P, Z), 5 * Math.sqrt(3) - 5, "terceira distância");
    const q = quadro([0, 10, 0, h]);
    q.poli([A, B, C]);
    q.seg(P, X);
    q.seg(P, Y);
    q.seg(P, Z, "pede");
    q.reto(A, X, P);
    q.reto(A, Y, P);
    q.reto(C, Z, P, "pede");
    q.ponto(P);
    q.txt(meio(P, X), "2", "c", "dado", 4, -7);
    q.txt(meio(P, Y), "3", "c", "dado", 2, 0);
    q.txt(meio(P, Z), "*x* = ?", "d", "pergunta", -3, 0);
    q.txt(meio(P, Z), "5√3 − 5", "d", "sol", -3, 0);
    q.cota(B, C, "10", A);
    return q.pronta("Triângulo equilátero de lado 10 com um ponto interior e as distâncias dele aos três lados, duas delas iguais a 2 e 3.");
  },
  "LEMA-0068": () => {
    const [A, B, C] = lados(7, 8, 9), I = incentro(A, B, C), D = pe(I, B, C), E = pe(I, C, A), F = pe(I, A, B);
    perto(dist(A, B), 9, "AB");
    perto(dist(C, A), 8, "CA");
    perto(dist(A, F), 5, "AF");
    perto(dist(B, D), 4, "BD");
    perto(dist(C, E), 3, "CE");
    const G = encontro(A, D, B, E);
    perto(dist(encontro(C, F, A, D), G), 0, "concorrem");
    const q = quadro([0, 7, -0.6, A[1]], { borda: 40 });
    q.poli([A, B, C]);
    q.circ(I, inraio(A, B, C), "dado", "apoio");
    q.seg(A, F, "pede", "grosso");
    q.seg(B, D, "pede", "grosso");
    q.seg(C, E, "pede", "grosso");
    for (const P of [D, E, F]) q.ponto(P);
    q.txt(A, "*A*", "c");
    q.txt(B, "*B*", "be");
    q.txt(C, "*C*", "bd");
    q.txt(D, "*D*", "b");
    q.txt(E, "*E*", "cd", "dado", -2, 0);
    q.txt(F, "*F*", "ce", "dado", 2, 0);
    q.cota(B, C, "7", A, "dado", 34);
    q.cota(A, C, "8", B, "dado", 24, 0.36);
    q.cota(A, B, "9", C, "dado", 24, 0.72);
    q.cota(A, F, "?", C, "pergunta", 13);
    q.cota(B, D, "?", A, "pergunta", 17);
    q.cota(C, E, "?", B, "pergunta", 13);
    q.cota(A, F, "5", C, "sol", 13);
    q.cota(B, D, "4", A, "sol", 17);
    q.cota(C, E, "3", B, "sol", 13);
    q.seg(A, D, "sol", "fino");
    q.seg(B, E, "sol", "fino");
    q.seg(C, F, "sol", "fino");
    q.ponto(G, "sol");
    return q.pronta("Triângulo ABC de lados 7, 8 e 9 com o círculo inscrito e os pontos de tangência D, E e F.");
  },
  "LEMA-0069": () => {
    // BC na vertical e A à esquerda, para o ex-incírculo caber deitado
    const gira = ([x, y]) => [-y, -x];
    const [a0, b0, c0] = lados(10, 12, 14), A = gira(a0), B = gira(b0), C = gira(c0);
    const s = 18, r = area([A, B, C]) / (s - 10);
    const TB = meio(A, B, s / 14), TC = meio(A, C, s / 12);
    const J = meio(A, incentro(A, B, C), s / (s - 10)), D = pe(J, B, C);
    perto(dist(B, C), 10, "BC");
    perto(dist(C, A), 12, "CA");
    perto(dist(J, D), r, "tangente a BC");
    perto(dist(J, pe(J, A, B)), r, "tangente a AB");
    perto(dist(J, pe(J, A, C)), r, "tangente a AC");
    perto(dist(B, D), 4, "BD");
    perto(dist(D, C), 6, "DC");
    // pontos de Nagel: toques dos outros ex-incírculos
    const E = meio(C, A, (s - 10) / 12), F = meio(A, B, (s - 12) / 14), N = encontro(A, D, B, E);
    perto(dist(encontro(C, F, A, D), N), 0, "concorrem");
    const q = quadro(caixa([A, TB, TC, ...bordas(J, r)]), { borda: 24 });
    q.circ(J, r);
    q.poli([A, B, C]);
    q.seg(B, TB, "dado", "tracejo");
    q.seg(C, TC, "dado", "tracejo");
    q.ponto(D);
    q.txt(A, "*A*", "e", "dado", 2, 0);
    q.txt(B, "*B*", B[1] > C[1] ? "c" : "b", "dado", -6, 0);
    q.txt(C, "*C*", B[1] > C[1] ? "b" : "c", "dado", -6, 0);
    q.txt(D, "*D*", "d", "dado", -2, 0);
    q.cota(A, B, "14", C);
    q.cota(A, C, "12", B);
    q.txt(meio(B, D), "?", "e", "pergunta", 3, 0);
    q.txt(meio(D, C), "?", "e", "pergunta", 3, 0);
    q.txt(meio(B, D), "4", "e", "sol", 3, 0);
    q.txt(meio(D, C), "6", "e", "sol", 3, 0);
    q.txt([A[0] + 2, J[1] + r - 2], "*BC* = 10", "m");
    q.seg(A, D, "sol", "fino");
    q.seg(B, E, "sol", "fino");
    q.seg(C, F, "sol", "fino");
    q.ponto(N, "sol");
    return q.pronta("Triângulo ABC de lados 10, 12 e 14 com o ex-incírculo oposto a A, que toca o lado BC em D.");
  },
  "LEMA-0071": () => {
    const A = [0, 0], B = [24, 0], C = [0, 10], M = meio(B, C);
    perto(dist(B, C), 26, "hipotenusa");
    perto(dist(A, M), 13, "mediana");
    const q = quadro([0, 24, 0, 10]);
    q.poli([A, B, C]);
    q.reto(B, A, C);
    q.seg(A, M, "pede");
    q.igual(C, M);
    q.igual(M, B);
    q.cota(A, B, "24", C);
    q.cota(A, C, "10", B);
    q.txt(meio(A, M), "*x* = ?", "c", "pergunta", -14, -2);
    q.txt(meio(A, M), "13", "c", "sol", -8, -2);
    return q.pronta("Triângulo retângulo de catetos 10 e 24 com a mediana que sai do ângulo reto.");
  },
  "LEMA-0072": () => {
    // tangentes x, y, z com x + y + z = 18 e xyz = 18·3²
    const x = 7, d = Math.sqrt(11 ** 2 - (4 * 162) / 7), y = (11 + d) / 2, z = (11 - d) / 2;
    const [A, B, C] = lados(y + z, x + z, x + y), I = incentro(A, B, C), T = pe(I, B, C);
    perto(dist(A, B) + dist(B, C) + dist(C, A), 36, "perímetro");
    perto(dist(I, T), 3, "r");
    perto(area([A, B, C]), 54, "área");
    const q = quadro([...caixa([A, B, C]).slice(0, 2), -3.6, A[1]], { borda: 26 });
    q.regiao([A, B, C]);
    q.poli([A, B, C]);
    q.circ(I, 3);
    q.seg(I, T);
    q.ponto(I);
    q.txt(meio(I, T), "3", "d", "dado", -3, 0);
    q.txt(meio(B, C), "perímetro = 36", "b", "dado", 0, 0);
    q.txt(meio(B, C), "área = ?", "b", "pergunta", 0, 22);
    q.txt(meio(B, C), "área = 54", "b", "sol", 0, 22);
    return q.pronta("Triângulo de perímetro 36 com o círculo inscrito de raio 3.");
  },
  "LEMA-0073": () => {
    const [A, B, C] = lados(36, 29, 25), O = circuncentro(A, B, C), R = 145 / 8;
    perto(area([A, B, C]), 360, "área");
    for (const P of [A, B, C]) perto(dist(O, P), R, "R");
    const q = quadro(caixa(bordas(O, R)), { borda: 26 });
    q.circ(O, R, "pede");
    q.poli([A, B, C]);
    q.seg(O, C, "pede", "tracejo");
    q.ponto(O, "pede");
    q.txt(meio(O, C), "*R* = ?", "c", "pergunta", 0, -2);
    q.txt(meio(O, C), "145/8", "c", "sol", 0, -2);
    q.cota(B, C, "36", A, "dado", 17);
    q.cota(A, C, "29", B);
    q.cota(A, B, "25", C);
    q.txt(medio(A, B, C), "área 360", "m", "dado", 0, -4);
    return q.pronta("Triângulo de lados 25, 29 e 36 e área 360 com a circunferência circunscrita.");
  },
  "LEMA-0074": () => {
    const A = [0, 0], B = [20, 0], C = terceiro(A, B, 13, 11), r = 33, s = 22;
    const J = meio(C, incentro(A, B, C), s / (s - 20)), T = pe(J, A, B), TA = meio(C, A, s / 13), TB = meio(C, B, s / 11);
    perto(area([A, B, C]), 66, "área");
    for (const P of [T, TA, TB]) perto(dist(J, P), r, "tangência");
    const grau = (p) => (Math.atan2(p[1] - J[1], p[0] - J[0]) * 180) / Math.PI;
    const q = quadro(caixa([C, TA, TB, T, [T[0], T[1] - 2.5]], 0.6));
    q.poli([A, B, C]);
    q.seg(A, TA, "dado", "tracejo");
    q.seg(B, TB, "dado", "tracejo");
    q.arco(J, r, grau(TB), grau(TA), "pede");
    q.cota(A, B, "20", [10, -5], "dado", 15, 0.4);
    q.cota(A, C, "13", B);
    q.cota(B, C, "11", A);
    q.txt(T, "raio *r* = ?", "b", "pergunta", 0, 6);
    q.txt(T, "raio *r* = 33", "b", "sol", 0, 6);
    return q.pronta("Triângulo de lados 11, 13 e 20 com dois lados prolongados e o arco do círculo ex-inscrito que toca o lado 20.");
  },
  "LEMA-0075": () => {
    const C = [0, 0], A = [20, 0], B = [0, 15], H = pe(C, A, B);
    perto(dist(C, H), 12, "altura 12");
    perto(dist(B, C), 15, "altura 15");
    perto(dist(A, C), 20, "altura 20");
    perto(inraio(A, B, C), 5, "r");
    const I = incentro(A, B, C);
    const q = quadro([0, 20, 0, 15]);
    q.poli([A, B, C]);
    q.reto(A, C, B);
    q.seg(C, H);
    q.reto(C, H, A);
    q.circ(I, 5, "pede");
    q.ponto(I, "pede");
    q.seg(I, [I[0], 0], "pede", "fino");
    q.cota(C, A, "20", B);
    q.cota(C, B, "15", A);
    q.txt(meio(C, H, 0.72), "12", "e", "dado", 3, -5);
    q.txt([5, 2.3], "*r* = ?", "d", "pergunta", -4, 0);
    q.txt([5, 2.3], "*r* = 5", "d", "sol", -4, 0);
    return q.pronta("Triângulo com as três alturas medindo 12, 15 e 20, duas delas sobre os próprios lados, e o círculo inscrito.");
  },
  "LEMA-0076": () => {
    const [A0, B0, C0] = lados(10, 8, 6);
    // gira o conjunto para os três ex-incírculos ocuparem melhor a caixa
    const t = -8, gira = (p) => polar([0, 0], Math.hypot(...p), (Math.atan2(p[1], p[0]) * 180) / Math.PI + t);
    const A = gira(A0), B = gira(B0), C = gira(C0), V = [A, B, C], s = 12, I = incentro(A, B, C);
    const ex = [0, 1, 2].map((i) => {
      const P = V[i], U = V[(i + 1) % 3], W = V[(i + 2) % 3], oposto = dist(U, W);
      const J = meio(P, I, s / (s - oposto)), r = dist(J, pe(J, U, W));
      perto(dist(J, pe(J, P, U)), r, "tangente");
      perto(dist(J, pe(J, P, W)), r, "tangente");
      return { J, r, P, U, W, oposto };
    });
    const raios = ex.map((e) => e.r).sort((a, b) => a - b);
    [4, 6, 12].forEach((v, i) => perto(raios[i], v, "ex-raio"));
    perto(inraio(A, B, C), 2, "r");
    const q = quadro(caixa(ex.flatMap((e) => bordas(e.J, e.r))), { borda: 8 });
    for (const e of ex) {
      q.circ(e.J, e.r, "dado", "apoio");
      // prolonga os lados até os pontos de tangência
      q.seg(e.U, pe(e.J, e.P, e.U), "dado", "fino");
      q.seg(e.W, pe(e.J, e.P, e.W), "dado", "fino");
      q.ponto(e.J);
    }
    q.poli([A, B, C], "dado", "grosso");
    q.circ(I, 2, "pede");
    for (const e of ex) {
      q.seg(e.J, [e.J[0] + e.r, e.J[1]], "dado", "tracejo");
      q.txt(meio(e.J, [e.J[0] + e.r, e.J[1]]), String(Math.round(e.r)), "c", "dado", 0, 2);
    }
    q.txt(I, "*r*", "m", "pede");
    const canto = caixa(ex.flatMap((e) => bordas(e.J, e.r)));
    q.txt([canto[0] - 5, canto[2] + 6], "*r* = ?", "m", "pergunta");
    q.txt([canto[0] - 5, canto[2] + 6], "*r* = 2", "m", "sol");
    return q.pronta("Triângulo com as três circunferências ex-inscritas, de raios 4, 6 e 12, e o círculo inscrito de raio r.");
  },
  "LEMA-0077": () => {
    const O = [0, 0], g = [100, 195, 340].map((t) => polar(O, 10, t)), I = incentro(...g);
    const e = [90, 210, 330].map((t) => polar(O, 10, t));
    perto(inraio(...e), 5, "r máximo");
    for (const P of [...g, ...e]) perto(dist(O, P), 10, "R");
    const q = quadro(caixa(bordas(O, 10)), { borda: 20 });
    q.circ(O, 10);
    q.poli(g);
    q.circ(I, inraio(...g), "pede");
    q.ponto(I, "pede");
    q.seg(I, pe(I, g[1], g[2]), "pede", "fino");
    q.txt(meio(I, pe(I, g[1], g[2])), "*r*", "d", "pede", -3, 0);
    q.ponto(O);
    q.seg(O, polar(O, 10, 30), "dado", "tracejo");
    q.txt(polar(O, 6, 30), "10", "c", "dado", -2, -1);
    q.poli(e, "sol", "tracejo");
    q.circ(O, 5, "sol");
    q.txt([0, -7.3], "máximo: *r* = 5", "m", "sol");
    return q.pronta("Circunferência de raio 10 com um triângulo inscrito qualquer e o seu círculo inscrito de raio r.");
  },
  "LEMA-0078": () => {
    const S = 9 * Math.sqrt(3), A = [2.2, (2 * S) / 8], B = [0, 0], C = [8, 0];
    const E = [[1, 0], [7, 0], [4, 3 * Math.sqrt(3)]];
    perto(area([A, B, C]), S, "área");
    perto(area(E), S, "área do equilátero");
    perto(dist(E[0], E[1]) ** 2 + dist(E[1], E[2]) ** 2 + dist(E[2], E[0]) ** 2, 108, "soma");
    const q = quadro([0, 8, -1.4, E[2][1]]);
    q.regiao([A, B, C]);
    q.poli([A, B, C]);
    q.cota(B, C, "*a*", A);
    q.cota(A, C, "*b*", B);
    q.cota(A, B, "*c*", C);
    q.txt([3.4, 1.3], "área 9√3", "m");
    q.poli(E, "sol", "tracejo");
    q.txt([4, -1.2], "mínimo 108: equilátero de lado 6", "m", "sol");
    return q.pronta("Triângulo de área 9 raiz de 3 com os lados a, b e c.");
  },
  "LEMA-0079": () => {
    const [A, B, C] = lados(7, 6, 5);
    perto(area([A, B, C]), 6 * Math.sqrt(6), "área");
    perto((110 - 6) / (4 * Math.sqrt(3)), (26 * Math.sqrt(3)) / 3, "limite");
    const q = quadro([0, 7, -1, A[1]]);
    q.regiao([A, B, C]);
    q.poli([A, B, C]);
    q.cota(B, C, "7", A);
    q.cota(A, C, "6", B);
    q.cota(A, B, "5", C);
    q.txt(medio(A, B, C), "*S* ≤ ?", "m", "pergunta");
    q.txt(medio(A, B, C), "*S* ≤ 26√3/3", "m", "sol");
    return q.pronta("Triângulo de lados 5, 6 e 7 com a área S.");
  },
  "LEMA-0080": () => {
    const A = [-9, 0], B = [9, 0], C = [4, 12], D = [-4, 12], O = [0, 6];
    perto(dist(A, B), 18, "base maior");
    perto(dist(C, D), 8, "base menor");
    perto(dist(B, C), 13, "lado");
    perto(dist(A, D), 13, "lado");
    for (const [p, r] of [[A, B], [B, C], [C, D], [D, A]]) perto(dist(O, pe(O, p, r)), 6, "tangência");
    const q = quadro([-9, 9, 0, 12]);
    q.circ(O, 6);
    q.poli([A, B, C, D]);
    q.cota(A, B, "18", O);
    q.cota(D, C, "8", O);
    q.cota(B, C, "*x* = ?", O, "pergunta");
    q.cota(B, C, "13", O, "sol");
    q.cota(A, D, "*x*", O, "pergunta");
    q.cota(A, D, "13", O, "sol");
    q.igual(A, D);
    q.igual(B, C);
    return q.pronta("Trapézio isósceles de bases 8 e 18 circunscrito a uma circunferência.");
  },
};

export const semFigura = {
  "LEMA-0055": "o desenho fiel de um triângulo com bissetrizes iguais já sai isósceles, que é justamente a conclusão da resolução",
};
