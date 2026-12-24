import { quadro, perto, dist, meio, mais, menos, vezes, angulo, area, pe, encontro, cruz } from "../desenho.mjs";

const faixa = (a, b, n = 80) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const elipse = (a, b) => faixa(0, 2 * Math.PI, 120).map((t) => [a * Math.cos(t), b * Math.sin(t)]);
/** Os dois ramos de x²/a² − y²/b² = 1 até |y| = alto. */
const hiperbola = (q, a, b, alto, c = "dado") => {
  const T = Math.asinh(alto / b);
  for (const s of [1, -1]) q.linha(faixa(-T, T).map((t) => [s * a * Math.cosh(t), b * Math.sinh(t)]), c);
};
/** Confere que um ponto do ramo desenhado tem |PF1 − PF2| = 2a. */
const naHiperbola = (P, a, c) => perto(Math.abs(dist(P, [-c, 0]) - dist(P, [c, 0])), 2 * a, "hipérbole");
const assintotas = (q, a, b, x, c = "sol") => {
  for (const s of [1, -1]) q.seg([-x, (-s * b * x) / a], [x, (s * b * x) / a], c, "tracejo");
};
const seta = (q, p, v, c = "dado") => {
  const f = mais(p, v), u = vezes(v, 1 / Math.hypot(...v)), n = [-u[1], u[0]], base = menos(f, vezes(u, 1.1));
  q.seg(p, f, c, "grosso");
  q.linha([mais(base, vezes(n, 0.55)), f, menos(base, vezes(n, 0.55))], c, "grosso");
};

export default {
  "LEMA-2594": () => {
    const O = [3, -2], P = [7, 1], r = 5, H = [7, -2];
    perto(dist(O, P), r, "raio");
    perto((P[0] - 3) ** 2 + (P[1] + 2) ** 2, 25, "equação");
    const q = quadro([-3, 9.5, -7.5, 4]);
    q.eixos([-3, 9.5], [-7.5, 4]);
    q.circ(O, r, "pede");
    q.ponto(O);
    q.ponto(P);
    q.txt(O, "(3, −2)", "b");
    q.txt(P, "(7, 1)", "cd");
    q.seg(O, P, "sol");
    q.seg(O, H, "sol", "tracejo");
    q.seg(H, P, "sol", "tracejo");
    q.txt(meio(O, H), "4", "b", "sol", 0, -3);
    q.txt(meio(H, P), "3", "e", "sol", 2);
    q.txt(meio(O, P), "5", "ce", "sol", 1, -2);
    return q.pronta("Plano cartesiano com a circunferência de centro (3, −2) que passa pelo ponto (7, 1).");
  },
  "LEMA-2595": () => {
    const E = elipse(6, 2);
    perto(dist(E[0], [0, 0]), 6, "semieixo maior");
    perto(dist(E[30], [0, 0]), 2, "semieixo menor");
    const q = quadro([-8.5, 8.5, -4.5, 4.5]);
    q.eixos([-8, 8], [-4, 4]);
    q.linha(E);
    for (const p of [[6, 0], [-6, 0], [0, 2], [0, -2]]) q.ponto(p);
    q.txt([6, 0], "(6, 0)", "bd", "dado", -4);
    q.txt([-6, 0], "(−6, 0)", "be", "dado", 4);
    q.txt([0, 2], "(0, 2)", "cd", "dado", 0, -4);
    q.txt([0, -2], "(0, −2)", "bd", "dado", 0, 2);
    q.seg([0, 0], [6, 0], "sol", "grosso");
    q.seg([0, 0], [0, 2], "sol", "grosso");
    q.txt([3, 0], "*a* = 6", "c", "sol", 0, 3);
    q.txt([0, 1], "*b* = 2", "e", "sol");
    q.txt([0, -4], "*x*²/36 + *y*²/4 = 1", "d", "sol", 14);
    return q.pronta("Elipse centrada na origem com vértices (±6, 0) e (0, ±2).");
  },
  "LEMA-2596": () => {
    const F = [12, 0], G = [-12, 0], B = [0, 5], O = [0, 0];
    perto(dist(B, F) + dist(B, G), 26, "soma focal = 2a");
    perto(dist(O, B), 5, "semieixo menor");
    const q = quadro([-14, 14, -9, 9], { borda: 24 });
    q.linha(elipse(13, 5));
    q.seg([-13, 0], [13, 0], "dado", "apoio");
    q.ponto(F);
    q.ponto(G);
    q.ponto(O);
    q.seg(O, B, "pede", "grosso");
    q.txt([0, 2.5], "*b* = ?", "e", "pergunta");
    q.txt([6, 0], "12", "b");
    q.seg([0, -7], [13, -7], "dado", "fino");
    q.seg([0, -6.4], [0, -7.6], "dado", "fino");
    q.seg([13, -6.4], [13, -7.6], "dado", "fino");
    q.txt([6.5, -7], "13", "b", "dado", 0, -2);
    q.seg(B, F, "sol");
    q.reto(F, O, B, "sol");
    q.txt([0, 2.5], "5", "e", "sol");
    q.txt(meio(B, F), "13", "cd", "sol", -4, 2);
    return q.pronta("Elipse com o semieixo maior 13 e a distância 12 do centro ao foco; o semieixo menor está destacado.");
  },
  "LEMA-2597": () => {
    const F = [6, 0], B = [0, 8];
    perto(dist(B, F) + dist(B, [-6, 0]), 20, "soma focal = 2a");
    perto(dist(F, [0, 0]) / 10, 3 / 5, "excentricidade");
    const q = quadro([-19, 19, -10.5, 10.5]);
    q.eixos([-13, 13], [-10.5, 10.5]);
    q.linha(elipse(10, 8));
    q.txt([19, 9.5], "*x*²/100 + *y*²/64 = 1", "e", "dado", 14, -2);
    q.ponto(F, "sol");
    q.ponto([-6, 0], "sol");
    q.seg(B, F, "sol");
    q.seg([0, 0], F, "sol", "grosso");
    q.txt([3, 0], "*c* = 6", "b", "sol");
    q.txt([0, 4], "8", "e", "sol");
    q.txt(meio(B, F), "10", "cd", "sol", -3, 2);
    q.txt([9, -8], "*e* = 6/10 = 3/5", "e", "sol", 82, 6);
    return q.pronta("Elipse de equação x ao quadrado sobre 100 mais y ao quadrado sobre 64 igual a 1.");
  },
  "LEMA-2598": () => {
    const P = [5, 9 / 4];
    naHiperbola(P, 4, 5);
    perto(dist([4, 0], [4, 3]), 3, "b");
    const q = quadro([-11, 11, -7, 7]);
    q.eixos([-10, 10], [-7, 7]);
    hiperbola(q, 4, 3, 6);
    q.ponto([4, 0]);
    q.ponto([-4, 0]);
    q.ponto(P);
    q.txt([4, 0], "4", "bd", "dado", 2, 2);
    q.txt([-4, 0], "−4", "be", "dado", -2, 2);
    q.txt(P, "(5, 9/4)", "d", "dado", 2, 8);
    assintotas(q, 4, 3, 8);
    q.poli([[4, 3], [-4, 3], [-4, -3], [4, -3]], "sol", "fino tracejo");
    q.seg([4, 0], [4, 3], "sol", "grosso");
    q.txt([4, 1.5], "3", "e", "sol", 4);
    q.txt([0, -7], "*x*²/16 − *y*²/9 = 1", "m", "sol", 0, 12);
    return q.pronta("Hipérbole centrada na origem com vértices (±4, 0), passando pelo ponto (5, 9/4).");
  },
  "LEMA-2599": () => {
    const F = [17, 0], G = [-17, 0], A = [8, 0], C = [8, 15], O = [0, 0];
    naHiperbola([8 * Math.cosh(1), 15 * Math.sinh(1)], 8, 17);
    perto(dist(O, C), 17, "c");
    perto(dist(F, G), 34, "distância focal");
    const q = quadro([-24, 24, -23, 23], { borda: 20 });
    q.eixos([-24, 23], [-22, 22]);
    hiperbola(q, 8, 15, 22);
    q.poli([C, [-8, 15], [-8, -15], [8, -15]], "dado", "fino tracejo");
    q.seg(O, A, "dado", "grosso");
    q.seg(A, C, "dado", "grosso");
    q.txt([4, 0], "8", "b");
    q.txt([8, 2.8], "15", "e", "dado", 2);
    q.ponto(F, "pede");
    q.ponto(G, "pede");
    q.seg([-17, -18.5], [17, -18.5], "pede", "fino");
    q.seg([-17, -17], [-17, -20], "pede", "fino");
    q.seg([17, -17], [17, -20], "pede", "fino");
    q.txt([0, -18.5], "?", "b", "pergunta", 10, -2);
    q.txt([0, -18.5], "34", "b", "sol", 14, -2);
    q.seg(O, C, "sol");
    q.txt([5.6, 10.5], "17", "ce", "sol", 1, -2);
    return q.pronta("Hipérbole com semieixo real 8 e semieixo imaginário 15, com a distância entre os focos indicada.");
  },
  "LEMA-2600": () => {
    const F = [5, 0], V = [3, 0];
    naHiperbola([3 * Math.cosh(1), 4 * Math.sinh(1)], 3, 5);
    perto(dist([0, 0], [3, 4]), 5, "c");
    perto(dist(F, [0, 0]) / dist(V, [0, 0]), 5 / 3, "excentricidade");
    const q = quadro([-13, 13, -10, 10]);
    q.eixos([-11, 11], [-9, 9]);
    hiperbola(q, 3, 4, 8.5);
    q.txt([0, 9], "*x*²/9 − *y*²/16 = 1", "e", "dado", -34, -6);
    q.ponto(F, "sol");
    q.ponto([-5, 0], "sol");
    q.poli([[3, 4], [-3, 4], [-3, -4], [3, -4]], "sol", "fino tracejo");
    q.seg([0, 0], [3, 4], "sol");
    q.seg([3, 0], [3, 4], "sol");
    q.txt([1.5, 0], "3", "b", "sol");
    q.txt([3, 2], "4", "d", "sol", -1);
    q.txt([1.5, 2], "5", "ce", "sol", 3);
    q.txt([5, 0], "*c* = 5", "b", "sol", 12, 1);
    q.txt([0, -9], "*e* = 5/3", "e", "sol", -14);
    return q.pronta("Hipérbole de equação x ao quadrado sobre 9 menos y ao quadrado sobre 16 igual a 1.");
  },
  "LEMA-2601": () => {
    const P = [2 * Math.cosh(12), 7 * Math.sinh(12)];
    assert0(Math.abs(cruz([0, 0], [2, 7], P)) / Math.hypot(2, 7) < 1e-3, "ramo não tende à assíntota");
    naHiperbola([2 * Math.cosh(1), 7 * Math.sinh(1)], 2, Math.sqrt(53));
    const q = quadro([-13, 13, -16, 16], { borda: 22 });
    q.eixos([-9, 9], [-15, 15]);
    hiperbola(q, 2, 7, 14);
    q.txt([-4, 12], "*x*²/4 − *y*²/49 = 1", "e", "dado", -10);
    assintotas(q, 2, 7, 4);
    q.poli([[2, 7], [-2, 7], [-2, -7], [2, -7]], "sol", "fino tracejo");
    q.seg([0, -7], [2, -7], "sol", "grosso");
    q.txt([1, -7], "2", "b", "sol", 0, -3);
    q.seg([7, 0], [7, 7], "sol", "fino");
    q.seg([6.5, 0], [7.5, 0], "sol", "fino");
    q.seg([6.5, 7], [7.5, 7], "sol", "fino");
    q.txt([7, 3.5], "7", "d", "sol");
    q.txt([-5, -12], "*y* = ±(7/2)*x*", "e", "sol", -4);
    return q.pronta("Hipérbole de equação x ao quadrado sobre 4 menos y ao quadrado sobre 49 igual a 1.");
  },
  "LEMA-2602": () => {
    const P = [4, 8], F = [4, 0];
    perto(dist(P, F), dist(P, [-4, P[1]]), "foco e diretriz");
    perto(P[1] ** 2, 16 * P[0], "passa por (4, 8)");
    const q = quadro([-8, 14, -13, 13]);
    q.eixos([-6, 12], [-12, 12]);
    q.linha(faixa(-12, 12).map((y) => [(y * y) / 16, y]));
    q.ponto([0, 0]);
    q.ponto(P);
    q.txt(P, "(4, 8)", "d", "dado", 2, 10);
    q.ponto(F, "sol");
    q.seg(F, P, "sol", "tracejo");
    q.txt(F, "*p* = 4", "bd", "sol", -4);
    q.txt([8, -11.3], "*y*² = 16*x*", "d", "sol", 6);
    return q.pronta("Parábola com vértice na origem e eixo x, passando pelo ponto (4, 8).");
  },
  "LEMA-2603": () => {
    const P = [6, 3], F = [0, 3];
    perto(dist(P, F), dist(P, [6, -3]), "foco e diretriz");
    perto(dist(F, [0, 0]), 3, "distância focal");
    const q = quadro([-10, 10, -2, 8]);
    q.eixos([-10, 10], [-1.5, 7.5]);
    q.curva((x) => (x * x) / 12, -9, 9, "dado", "grosso");
    q.ponto([0, 0]);
    q.ponto(P);
    q.txt(P, "(6, 3)", "bd", "dado", 0, -2);
    q.ponto(F, "sol");
    q.seg(F, P, "sol", "tracejo");
    q.seg([0, 0], F, "sol", "grosso");
    q.txt(F, "*F*", "ce", "sol");
    q.txt([0, 1.5], "3", "e", "sol");
    return q.pronta("Perfil parabólico de uma antena, com vértice na origem, passando pelo ponto (6, 3).");
  },
  "LEMA-2604": () => {
    const F = [5, 0], P = [5, 10];
    perto(P[1] ** 2, 20 * P[0], "curva");
    perto(dist(P, F), dist(P, [-5, 10]), "foco e diretriz");
    const q = quadro([-8, 16, -14, 14]);
    q.eixos([-6, 14], [-13, 13]);
    q.linha(faixa(-13, 13).map((y) => [(y * y) / 20, y]));
    q.txt([8.45, 13], "*y*² = 20*x*", "d", "dado", 4, 4);
    q.ponto(F, "sol");
    q.txt(F, "*F* = (5, 0)", "b", "sol", 6);
    return q.pronta("Parábola de equação y ao quadrado igual a 20x.");
  },
  "LEMA-2605": () => {
    const F = [3, 0], P = [3, 6];
    perto(P[1] ** 2, 12 * P[0], "curva");
    perto(dist(P, F), dist(P, [-3, 6]), "diretriz x = −3");
    const q = quadro([-9, 13, -11, 11]);
    q.eixos([-7, 11], [-10, 10]);
    q.linha(faixa(-10, 10).map((y) => [(y * y) / 12, y]));
    q.txt([8.3, 10], "*y*² = 12*x*", "d", "dado", 4, 4);
    q.seg([-3, -9.5], [-3, 9.5], "sol", "grosso");
    q.txt([-3, 9], "*x* = −3", "e", "sol");
    q.ponto(F, "sol");
    q.txt(F, "*F*", "b", "sol");
    q.seg(P, [-3, 6], "sol", "tracejo");
    q.seg(P, F, "sol", "tracejo");
    q.ponto(P, "sol");
    return q.pronta("Parábola de equação y ao quadrado igual a 12x.");
  },
  "LEMA-2607": () => {
    const A = [-2, 3], B = [5, 27], C = [5, 3];
    perto(dist(A, B), 25, "distância");
    const q = quadro([-2, 5, 3, 27]);
    q.seg(A, B, "pede");
    q.ponto(A);
    q.ponto(B);
    q.txt(A, "(−2, 3)", "e");
    q.txt(B, "(5, 27)", "e");
    q.txt(meio(A, B), "*d* = ?", "e", "pergunta");
    q.seg(A, C, "sol", "tracejo");
    q.seg(C, B, "sol", "tracejo");
    q.reto(A, C, B, "sol");
    q.cota(A, C, "7", B, "sol");
    q.cota(C, B, "24", A, "sol");
    q.txt(meio(A, B), "25", "e", "sol");
    return q.pronta("Segmento que liga os pontos (−2, 3) e (5, 27).");
  },
  "LEMA-2608": () => {
    const A = [-4, 9], B = [10, 1], M = [3, 5];
    perto(dist(A, M), dist(M, B), "metades");
    perto(dist(A, M) + dist(M, B), dist(A, B), "M no segmento");
    const q = quadro([-6, 12, -1, 11]);
    q.eixos([-6, 12], [-1, 11]);
    q.seg(A, B);
    q.ponto(A);
    q.ponto(B);
    q.ponto(M, "pede");
    q.txt(A, "(−4, 9)", "c");
    q.txt(B, "(10, 1)", "c", "dado", 6, -3);
    q.txt(M, "*M*", "cd", "pergunta");
    q.txt(M, "(3, 5)", "cd", "sol");
    q.igual(A, M, 1, "sol");
    q.igual(M, B, 1, "sol");
    return q.pronta("Segmento de extremidades (−4, 9) e (10, 1) com o ponto médio M marcado.");
  },
  "LEMA-2609": () => {
    const A = [1, 2], B = [7, 4], C = [4, 9], G = [4, 5];
    const M = [meio(B, C), meio(A, C), meio(A, B)];
    [A, B, C].forEach((V, i) => perto(dist(V, G), (2 / 3) * dist(V, M[i]), "baricentro"));
    const q = quadro([-1, 9, -0.5, 10.5]);
    q.eixos([-1, 9], [-0.5, 10.5]);
    q.poli([A, B, C]);
    q.txt(A, "(1, 2)", "b", "dado", 10);
    q.txt(B, "(7, 4)", "d");
    q.txt(C, "(4, 9)", "cd");
    q.ponto(G, "pede");
    q.txt(G, "*G*", "d", "pergunta");
    [A, B, C].forEach((V, i) => q.seg(V, M[i], "sol", "fino tracejo"));
        q.txt([6.2, 7], "*G* = (4, 5)", "d", "sol");
    return q.pronta("Triângulo de vértices (1, 2), (7, 4) e (4, 9) com o baricentro G marcado.");
  },
  "LEMA-2610": () => {
    const A = [2, 1], B = [8, 3], C = [4, 7];
    perto(area([A, B, C]), 16, "área");
    const q = quadro([-1, 10, -0.5, 8.5]);
    q.eixos([-1, 10], [-0.5, 8.5]);
    q.regiao([A, B, C]);
    q.poli([A, B, C]);
    q.txt(A, "(2, 1)", "b", "dado", 6);
    q.txt(B, "(8, 3)", "d");
    q.txt(C, "(4, 7)", "c");
    q.txt([4.65, 3.6], "*A* = ?", "m", "pergunta");
    q.txt([4.65, 3.6], "16", "m", "sol");
    return q.pronta("Triângulo de vértices (2, 1), (8, 3) e (4, 7).");
  },
  "LEMA-2611": () => {
    const A = [2, 5], B = [6, -1], y = (x) => (16 - 3 * x) / 2;
    perto(y(A[0]), A[1], "passa em A");
    perto(y(B[0]), B[1], "passa em B");
    const q = quadro([-2, 11, -3, 9]);
    q.eixos([-2, 11], [-3, 9]);
    q.curva(y, 0, 7, "pede");
    q.ponto(A);
    q.ponto(B);
    q.txt(A, "(2, 5)", "cd");
    q.txt(B, "(6, −1)", "d", "dado", 0, -5);
    q.txt([3, 3.5], "3*x* + 2*y* − 16 = 0", "d", "sol", 10, -4);
    return q.pronta("Reta que passa pelos pontos (2, 5) e (6, −1).");
  },
  "LEMA-2612": () => {
    const y = (x) => -2 * x + 5, P = [0, 5];
    perto(4 * 1 + 2 * y(1) - 10, 0, "reta");
    perto(y(0), P[1], "corte em y");
    const q = quadro([-5, 8, -3, 8]);
    q.eixos([-3, 6], [-3, 8]);
    q.curva(y, -1.2, 3.8);
    q.txt([2.5, 0], "4*x* + 2*y* − 10 = 0", "cd", "dado", 4, -14);
    q.ponto(P, "pede");
    q.txt(P, "?", "e", "pergunta");
    q.txt(P, "(0, 5)", "e", "sol", 0, 2);
    q.txt([2.5, 0], "*y* = −2*x* + 5", "cd", "sol", 4, -36);
    return q.pronta("Reta de equação 4x mais 2y menos 10 igual a zero, com o ponto em que corta o eixo y marcado.");
  },
  "LEMA-2613": () => {
    const A = [-1, 4], B = [3, 16], C = [3, 4];
    perto((B[1] - A[1]) / (B[0] - A[0]), 3, "inclinação");
    perto(dist(C, B) / dist(A, C), 3, "cateto oposto sobre adjacente");
    const q = quadro([-6, 8, -1, 19]);
    q.eixos([-5, 7], [-1, 19]);
    q.seg([-2, 1], [4, 19]);
    q.ponto(A);
    q.ponto(B);
    q.txt(A, "(−1, 4)", "e");
    q.txt(B, "(3, 16)", "d", "dado", 2);
    q.seg(A, C, "sol", "tracejo");
    q.seg(C, B, "sol", "tracejo");
    q.reto(A, C, B, "sol");
    q.txt([1.5, 4], "4", "b", "sol");
    q.txt([3, 10], "12", "d", "sol");
    q.txt([3, 4], "*m* = 12/4 = 3", "bd", "sol", 4, 2);
    return q.pronta("Reta que passa pelos pontos (−1, 4) e (3, 16).");
  },
  "LEMA-2614": () => {
    const O = [0, 0], P = [6, 3], Q = [2, 6];
    perto(Math.tan((angulo(P, O, Q) * Math.PI) / 180), 1, "tangente");
    const q = quadro([-2, 8, -1.5, 7]);
    q.eixos([-2, 7.5], [-1.5, 7]);
    q.seg([-1.6, -0.8], P);
    q.seg([-0.4, -1.2], Q);
    q.txt(P, "*m* = 1/2", "d", "dado", -2, 0);
    q.txt(Q, "*m* = 3", "d");
    q.ang(P, O, Q, "", "pede", 40);
    q.ang(P, O, Q, "*θ*", "pergunta", 40);
    q.ang(P, O, Q, "45°", "sol", 40);
    q.txt([4.6, 5], "tg *θ* = 1", "d", "sol");
    return q.pronta("Duas retas de coeficientes angulares 1/2 e 3, com o ângulo agudo entre elas marcado.");
  },
  "LEMA-2615": () => {
    const r = (x) => 5 * x - 2, s = (x) => 5 * x + 3, P = [2, 13];
    perto(s(P[0]), P[1], "passa em (2, 13)");
    perto((s(1) - s(0)), (r(1) - r(0)), "paralelas");
    const q = quadro([-8, 10, -4, 17]);
    q.eixos([-4, 6], [-4, 17]);
    q.curva(r, -0.3, 3.4);
    q.curva(s, -1.1, 2.7, "pede");
    q.ponto(P);
    q.txt(P, "(2, 13)", "e", "dado", -16, -4);
    q.txt([3.2, r(3.2)], "*y* = 5*x* − 2", "d", "dado", 2);
    q.txt([2.7, s(2.7)], "?", "d", "pergunta");
    q.txt([2.7, s(2.7)], "*y* = 5*x* + 3", "d", "sol", 0, -2);
    return q.pronta("Reta y igual a 5x menos 2 e a reta paralela a ela que passa pelo ponto (2, 13).");
  },
  "LEMA-2616": () => {
    const r = (x) => 3 * x + 1, s = (x) => -x / 3 - 4, I = [-1.5, -3.5];
    perto(r(I[0]), I[1], "I na primeira");
    perto(s(I[0]), I[1], "I na segunda");
    perto(angulo([0, r(0)], I, [0, s(0)]), 90, "perpendiculares");
    const q = quadro([-8, 8, -8, 5]);
    q.eixos([-7, 7], [-7.5, 5]);
    q.curva(r, -2.8, 1.2);
    q.curva(s, -7, 6, "pede");
    q.reto([0, r(0)], I, [0, s(0)]);
    q.txt([1.2, r(1.2)], "*y* = 3*x* + 1", "d", "dado", 0, 4);
    q.txt([4, s(4)], "*y* = *kx* − 4", "b", "dado", 8, 2);
    q.txt([-6, s(-6)], "*k* = ?", "c", "pergunta");
    q.txt([-6, s(-6)], "*k* = −1/3", "c", "sol");
    return q.pronta("Retas y igual a 3x mais 1 e y igual a kx menos 4, perpendiculares entre si.");
  },
  "LEMA-2617": () => {
    const A = [1, -2], v = [3, 4], P = [16, 18];
    perto(dist(A, P), 5 * Math.hypot(...v), "cinco vetores");
    perto(cruz(A, mais(A, v), P), 0, "P na reta");
    const q = quadro([-6, 23, -5, 23]);
    q.eixos([-4, 21], [-5, 23]);
    q.seg([-0.5, -4], [18.25, 21]);
    seta(q, A, v);
    q.ponto(A);
    q.txt(A, "(1, −2)", "d", "dado", 2, 4);
    q.txt(mais(A, v), "*v* = (3, 4)", "d", "dado", 0, 6);
    q.ponto(P, "sol");
    for (let t = 1; t < 5; t++) q.ponto(mais(A, vezes(v, t)), "sol");
    q.txt(P, "(16, 18)", "d", "sol", 0, 4);
    q.txt(mais(A, vezes(v, 3)), "*t* = 5", "d", "sol", 6, 6);
    return q.pronta("Reta que passa pelo ponto (1, −2) com vetor diretor (3, 4).");
  },
  "LEMA-2618": () => {
    const A = [6, 0], B = [0, -4], y = (x) => (2 / 3) * x - 4;
    perto(A[0] / 6 - A[1] / 4, 1, "A na equação");
    perto(B[0] / 6 - B[1] / 4, 1, "B na equação");
    perto(y(6), 0, "reta por A");
    const q = quadro([-4, 11, -6, 3]);
    q.eixos([-3, 10], [-6, 3]);
    q.curva(y, -2, 9);
    q.ponto(A);
    q.ponto(B);
    q.txt(A, "(6, 0)", "ce", "dado", 2, -2);
    q.txt(B, "(0, −4)", "bd", "dado", 2, -2);
    q.txt([2, -5], "*x*/6 − *y*/4 = 1", "d", "sol", 40, 2);
    return q.pronta("Reta que corta o eixo x em (6, 0) e o eixo y em (0, −4).");
  },
  "LEMA-2619": () => {
    // projeção oblíqua: y para a direita, z para cima, x saindo para a frente
    const k = 0.6 * Math.SQRT1_2, f = ([x, y, z]) => [y - k * x * 1.6, z - k * x * 1.6];
    const A = [2, 0, 0], B = [0, 3, 0], C = [0, 0, 6], O = f([0, 0, 0]);
    for (const [x, y, z] of [A, B, C]) perto(3 * x + 2 * y + z - 6, 0, "plano");
    perto(dist(O, f(B)), 3, "eixo y");
    perto(dist(O, f(C)), 6, "eixo z");
    const q = quadro([-4.5, 6, -3.2, 7.8]);
    for (const [p, n, lado] of [[[4, 0, 0], "x", "be"], [[0, 4.6, 0], "y", "d"], [[0, 0, 7.3], "z", "c"]]) {
      q.seg(O, f(p), "dado", "apoio");
      q.txt(f(p), `*${n}*`, lado);
    }
    q.regiao([A, B, C].map(f), "pede");
    q.poli([A, B, C].map(f), "pede");
    for (const p of [A, B, C]) q.ponto(f(p));
    q.txt(f(A), "(2, 0, 0)", "e", "dado", -2, -2);
    q.txt(f(B), "(0, 3, 0)", "b", "dado", 8);
    q.txt(f(C), "(0, 0, 6)", "e");
    q.txt(f([0, 1.6, 4.4]), "3*x* + 2*y* + *z* − 6 = 0", "d", "sol", -6, -8);
    return q.pronta("Eixos x, y e z com o plano que passa pelos pontos (2, 0, 0), (0, 3, 0) e (0, 0, 6).");
  },
  "LEMA-2620": () => {
    // projeção ortogonal: o contorno da esfera é um círculo de raio verdadeiro
    const az = (-30 * Math.PI) / 180, el = (18 * Math.PI) / 180;
    const u = [-Math.sin(az), Math.cos(az), 0], v = [-Math.sin(el) * Math.cos(az), -Math.sin(el) * Math.sin(az), Math.cos(el)], w = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
    const em = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], f = (p) => [em(p, u), em(p, v)];
    const C = [1, -2, 3], P = [3, 1, 9], M = [3, -2, 3], N = [3, 1, 3], r = 7, c = f(C);
    const d = [P[0] - C[0], P[1] - C[1], P[2] - C[2]];
    perto(Math.hypot(dist(c, f(P)), em(d, w)), r, "raio");
    const q = quadro([c[0] - 12, c[0] + 12, c[1] - 7.4, c[1] + 7.4], { borda: 16 });
    q.circ(c, r);
    // equador, com a metade de trás tracejada
    const eq = (a, b) => faixa(a, b).map((t) => f([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t), C[2]]));
    q.linha(eq(az - Math.PI / 2, az + Math.PI / 2), "dado", "apoio");
    q.linha(eq(az + Math.PI / 2, az + (3 * Math.PI) / 2), "dado", "apoio tracejo");
    q.seg(c, f(P), "pede");
    q.ponto(c);
    q.ponto(f(P));
    q.txt(c, "(1, −2, 3)", "e", "dado", 0, -4);
    q.txt(f(P), "(3, 1, 9)", "e", "dado", 0, -4);
    q.linha([C, M, N, P].map(f), "sol", "tracejo");
    q.txt(meio(c, f(M)), "2", "b", "sol", -2, -2);
    q.txt(meio(f(M), f(N)), "3", "b", "sol", 0, -2);
    q.txt(meio(f(N), f(P)), "6", "d", "sol", -2, 0);
    q.txt(meio(c, f(P)), "7", "ce", "sol", 4, 4);
    return q.pronta("Esfera de centro (1, −2, 3) com o raio até o ponto (3, 1, 9).");
  },
};

function assert0(ok, nome) { if (!ok) throw new Error(nome); }

export const semFigura = {
  "LEMA-2606": "parábola alta e estreita (vértice (2, 21), largura 4): em escala igual nos dois eixos fica ilegível",
};
