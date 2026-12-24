import { quadro, perto, dist, angulo, area, meio, polar, incentro, circuncentro, pe } from "../desenho.mjs";

// polígono regular de n lados e lado s, centrado na origem, com um lado horizontal embaixo
const regular = (n, s) => {
  const R = s / (2 * Math.sin(Math.PI / n));
  const P = Array.from({ length: n }, (_, i) => polar([0, 0], R, -90 - 180 / n + (360 * i) / n));
  P.forEach((p, i) => perto(dist(p, P[(i + 1) % n]), s, "lado"));
  return P;
};
// moldura do polígono, com folga embaixo para a área escrita na resolução
const moldura = (P) => {
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return quadro([Math.min(...xs), Math.max(...xs), y0 - 0.12 * (y1 - y0), y1]);
};
const nomes = { 3: "Triângulo equilátero", 4: "Quadrado", 5: "Pentágono regular", 6: "Hexágono regular", 7: "Heptágono regular", 8: "Octógono regular", 9: "Eneágono regular", 10: "Decágono regular", 11: "Hendecágono regular", 12: "Dodecágono regular" };

// área de polígono regular: na resolução, divide em n triângulos a partir do centro e destaca um
const areaRegular = (n, s, valor, rotulo, resposta, casas) => () => {
  const P = regular(n, s), O = [0, 0], M = meio(P[0], P[1]);
  perto(area(P), valor, "área");
  if (casas !== undefined) perto(+area(P).toFixed(2), casas, "área arredondada");
  const q = moldura(P);
  q.poli(P);
  q.cota(P[0], P[1], rotulo, O);
  q.txt(O, "*A* = ?", "m", "pergunta");
  for (const p of P) q.seg(O, p, "sol", "apoio fino");
  q.poli([O, P[0], P[1]], "sol");
  q.seg(O, M, "sol", "tracejo");
  q.reto(P[0], M, O, "sol");
  q.ponto(O, "sol");
  q.txt(M, resposta, "b", "sol", 0, 25);
  return q.pronta(`${nomes[n]} de lado ${rotulo.replace(/ .*/, "")}.`);
};

export default {
  "LEMA-2351": () => {
    const P = [[0, 0], [6, 0], [6, 2.8], [0, 2.8]];
    perto(area(P), 16.8, "área");
    const q = quadro([-0.8, 6.8, 0, 2.8]);
    q.poli(P);
    q.reto(P[1], P[0], P[3]);
    q.cota(P[0], P[1], "6 m", P[2]);
    q.cota(P[1], P[2], "2,8 m", P[0]);
    q.txt([3, 1.4], "*A* = ?", "m", "pergunta");
    q.txt([3, 1.4], "*A* = 16,8 m²", "m", "sol");
    return q.pronta("Parede retangular de 6 m por 2,8 m.");
  },
  "LEMA-2352": () => {
    const A = [0, 0], B = [9, 0], C = [12, 4], D = [3, 4], H = [3, 0];
    perto(area([A, B, C, D]), 36, "área");
    perto(dist(D, H), 4, "altura");
    const q = quadro([-0.8, 12.6, -0.6, 4.6]);
    q.eixos([-0.8, 12.6], [-0.6, 4.6]);
    q.poli([A, B, C, D]);
    for (const p of [A, B, C, D]) q.ponto(p);
    q.txt(A, "(0, 0)", "be", "dado", 4, 2);
    q.txt(B, "(9, 0)", "b");
    q.txt(C, "(12, 4)", "c");
    q.txt(D, "(3, 4)", "c", "dado", 16);
    q.txt([7, 2], "*A* = ?", "m", "pergunta");
    q.seg(D, H, "sol", "tracejo");
    q.reto(D, H, B, "sol");
    q.txt([3, 2], "4", "d", "sol", -2);
    q.txt([6, 0], "9", "c", "sol");
    q.txt([7.5, 2], "*A* = 36", "m", "sol");
    return q.pronta("Paralelogramo no plano cartesiano com vértices (0, 0), (9, 0), (12, 4) e (3, 4).");
  },
  "LEMA-2353": () => {
    const A = [0, 0], B = [30, 0], C = [24, 15], D = [6, 15], H = [6, 0];
    perto(dist(A, B), 30, "base maior");
    perto(dist(C, D), 18, "base menor");
    perto(dist(D, H), 15, "altura");
    perto(area([A, B, C, D]), 360, "área");
    const q = quadro([0, 30, 0, 15]);
    q.poli([A, B, C, D]);
    q.seg(D, H, "dado", "tracejo");
    q.reto(D, H, B);
    q.cota(A, B, "30 m", C);
    q.cota(D, C, "18 m", A);
    q.txt([6, 7.5], "15 m", "d");
    q.txt([18, 7.5], "*A* = ?", "m", "pergunta");
    q.txt([18, 7.5], "*A* = 360 m²", "m", "sol");
    return q.pronta("Trapézio com bases de 30 m e 18 m e altura de 15 m.");
  },
  "LEMA-2354": () => {
    const E = [-25, 0], D = [25, 0], S = [0, -40], N = [0, 40], O = [0, 0];
    perto(dist(N, S), 80, "diagonal maior");
    perto(dist(E, D), 50, "diagonal menor");
    perto(area([E, S, D, N]), 2000, "área");
    const q = quadro([-33, 33, -40, 40], { borda: 14 });
    q.poli([E, S, D, N]);
    q.seg(E, D, "dado", "tracejo");
    q.seg(N, S, "dado", "tracejo");
    q.reto(D, O, N);
    q.txt([0, 8], "80 cm", "d", "dado", -3);
    q.txt([-12.5, 0], "50 cm", "b", "dado", 0, -2);
    q.txt([33, -28], "*A* = ?", "m", "pergunta");
    q.txt([33, -28], "*A* = 2000 cm²", "m", "sol", 14);
    return q.pronta("Pipa em forma de losango com diagonais de 80 cm e 50 cm.");
  },
  "LEMA-2355": () => {
    const O = [0, 0], A = [-0.7, 0], B = [0.7, 0];
    perto(dist(A, B), 1.4, "diâmetro");
    perto(Math.PI * dist(O, B) ** 2, 0.49 * Math.PI, "área");
    const q = quadro([-0.7, 0.7, -0.7, 0.7]);
    q.circ(O, 0.7);
    q.seg(A, B);
    q.ponto(O);
    q.txt(O, "1,4 m", "c");
    q.txt([0, -0.35], "*A* = ?", "m", "pergunta");
    q.txt([0.35, 0], "0,7", "b", "sol");
    q.txt([0, -0.4], "*A* = 0,49π m²", "m", "sol");
    return q.pronta("Tampo de mesa circular com diâmetro de 1,4 m.");
  },
  "LEMA-2357": () => {
    const O = [0, 0], A = polar(O, 9, 50), B = polar(O, 9, 130);
    perto(angulo(A, O, B), 80, "ângulo");
    perto(dist(O, A), 9, "raio");
    perto((angulo(A, O, B) * Math.PI * dist(O, A) ** 2) / 360, 18 * Math.PI, "área do setor");
    const arco = Array.from({ length: 81 }, (_, i) => polar(O, 9, 50 + i));
    const q = quadro([-6.5, 6.5, 0, 9]);
    q.seg(O, A);
    q.seg(O, B);
    q.arco(O, 9, 50, 130);
    q.ang(A, O, B, "80°", "dado", 26);
    q.ponto(O);
    q.cota(O, A, "9 m", B);
    q.txt([0, 6.2], "*A* = ?", "m", "pergunta");
    q.txt([0, 6.2], "*A* = 18π m²", "m", "sol");
    return q.pronta("Setor circular de raio 9 m e ângulo central de 80 graus.");
  },
  "LEMA-2360": () => {
    const A = [1, 1], B = [11, 1], C = [4, 8], H = [4, 1];
    perto(area([A, B, C]), 35, "área");
    perto(dist(C, H), 7, "altura");
    const q = quadro([-0.3, 11.8, -0.3, 8.6], { borda: 24 });
    q.eixos([-0.3, 11.8], [-0.3, 8.6]);
    q.poli([A, B, C]);
    for (const p of [A, B, C]) q.ponto(p);
    q.txt(A, "(1, 1)", "b", "dado", 6, -2);
    q.txt(B, "(11, 1)", "b", "dado", -6, -2);
    q.txt(C, "(4, 8)", "d", "dado", 0, -6);
    q.txt([5.6, 3.4], "*A* = ?", "m", "pergunta");
    q.seg(C, H, "sol", "tracejo");
    q.reto(C, H, B, "sol");
    q.txt([4, 4.5], "7", "d", "sol", -3);
    q.txt([7.5, 1], "10", "b", "sol");
    q.txt([6, 3], "*A* = 35", "m", "sol");
    return q.pronta("Triângulo no plano cartesiano com vértices (1, 1), (11, 1) e (4, 8).");
  },
  "LEMA-2361": () => {
    const P = regular(3, 80), [A, B, C] = P, M = meio(A, B);
    perto(area(P), 1600 * Math.sqrt(3), "área");
    const q = moldura(P);
    q.poli(P);
    for (let i = 0; i < 3; i++) q.igual(P[i], P[(i + 1) % 3]);
    q.cota(A, B, "80 cm", C, "dado", 15, 0.7);
    q.txt([0, 0], "*A* = ?", "m", "pergunta");
    q.seg(C, M, "sol", "tracejo");
    q.reto(C, M, B, "sol");
    q.txt(meio(C, M, 0.68), "40√3", "d", "sol");
    q.txt(M, "*A* = 1600√3 cm²", "b", "sol", 0, 25);
    return q.pronta("Placa em forma de triângulo equilátero de lado 80 cm.");
  },
  "LEMA-2362": () => {
    const P = regular(3, 14), [A, B, C] = P, H = pe(C, A, B);
    perto(dist(C, H), 7 * Math.sqrt(3), "altura");
    const q = moldura(P);
    q.poli(P);
    for (let i = 0; i < 3; i++) q.igual(P[i], P[(i + 1) % 3]);
    q.cota(A, B, "14", C, "dado", 15, 0.7);
    q.seg(C, H, "pede", "tracejo");
    q.reto(C, H, B, "pede");
    q.txt(meio(C, H, 0.68), "*h* = ?", "d", "pergunta");
    q.txt(meio(C, H, 0.68), "7√3", "d", "sol", -3);
    return q.pronta("Triângulo equilátero de lado 14 com a altura tracejada.");
  },
  "LEMA-2363": () => {
    const P = regular(3, 18), [A, B, C] = P, I = incentro(A, B, C), T = pe(I, A, B);
    for (let i = 0; i < 3; i++) perto(dist(I, pe(I, P[i], P[(i + 1) % 3])), 3 * Math.sqrt(3), "raio inscrito");
    const q = moldura(P);
    q.poli(P);
    q.circ(I, dist(I, T), "pede");
    q.seg(I, T, "pede");
    q.reto(I, T, B, "pede");
    q.ponto(I, "pede");
    q.cota(A, B, "18", C, "dado", 15, 0.7);
    q.txt(meio(I, T), "*r* = ?", "d", "pergunta", -3);
    q.txt(meio(I, T), "3√3", "d", "sol", -3);
    return q.pronta("Triângulo equilátero de lado 18 com o círculo inscrito e um raio traçado.");
  },
  "LEMA-2364": () => {
    const P = regular(3, 12), [A, B, C] = P, O = circuncentro(A, B, C);
    for (const p of P) perto(dist(O, p), 4 * Math.sqrt(3), "raio circunscrito");
    const R = dist(O, A), q = quadro([-R, R, -R, R], { borda: 24 });
    q.circ(O, R);
    q.poli(P);
    q.seg(O, B, "pede");
    q.ponto(O, "pede");
    q.cota(A, B, "12", C, "dado", 13);
    q.txt(meio(O, B), "*R* = ?", "be", "pergunta", 10, 2);
    q.txt(meio(O, B), "4√3", "be", "sol", 10, 2);
    return q.pronta("Triângulo equilátero de lado 12 inscrito em um círculo, com um raio traçado.");
  },
  "LEMA-2365": () => {
    const P = regular(6, 8), O = [0, 0], M = meio(P[0], P[1]);
    perto(dist(O, M), 4 * Math.sqrt(3), "apótema");
    const q = moldura(P);
    q.poli(P);
    q.cota(P[0], P[1], "8", O);
    q.seg(O, M, "pede");
    q.reto(O, M, P[1], "pede");
    q.ponto(O, "pede");
    q.txt(meio(O, M), "*x* = ?", "d", "pergunta");
    q.txt(meio(O, M), "4√3", "d", "sol");
    return q.pronta("Hexágono regular de lado 8 com o apótema traçado do centro ao meio de um lado.");
  },
  "LEMA-2366": areaRegular(6, 10, 150 * Math.sqrt(3), "10 cm", "*A* = 150√3 cm²"),
  "LEMA-2368": () => {
    const P = regular(15, 1), V = P[0], a = P[14], b = P[1];
    perto(angulo(a, V, b), 156, "ângulo interno");
    const q = quadro([-2.5, 2.5, -2.4, 2.45]);
    q.poli(P);
    q.ang(a, V, b, "", "pede", 26);
    q.ang(a, V, b, "*x* = ?", "pergunta", 26);
    q.ang(a, V, b, "156°", "sol", 26);
    return q.pronta("Polígono regular de 15 lados com um ângulo interno marcado.");
  },
  "LEMA-2370": () => {
    const P = Array.from({ length: 24 }, (_, i) => polar([0, 0], 10, 97.5 - 15 * i)), O = [0, 0];
    perto(angulo(P[0], O, P[1]), 15, "ângulo central");
    P.forEach((p, i) => perto(dist(p, P[(i + 1) % 24]), dist(P[0], P[1]), "cabines igualmente espaçadas"));
    const q = quadro([-10, 10, -10, 10], { borda: 30 });
    q.poli(P);
    for (const p of P) q.ponto(p);
    q.seg(O, P[0], "pede");
    q.seg(O, P[1], "pede");
    q.ang(P[0], O, P[1], "", "pede", 34);
    q.ponto(O);
    q.txt([0, 10], "*θ* = ?", "c", "pergunta", 0, -2);
    q.txt([0, 10], "15°", "c", "sol", 0, -2);
    return q.pronta("Roda-gigante como polígono regular de 24 vértices, com o ângulo central entre duas cabines vizinhas marcado.");
  },
  "LEMA-2371": areaRegular(3, 8, 16 * Math.sqrt(3), "8", "*A* = 16√3"),
  "LEMA-2372": areaRegular(4, 9, 81, "9", "*A* = 81"),
  "LEMA-2373": areaRegular(5, 6, 45 / Math.tan(Math.PI / 5), "6 m", "*A* ≈ 61,94 m²", 61.94),
  "LEMA-2374": areaRegular(6, 4, 24 * Math.sqrt(3), "4", "*A* = 24√3"),
  "LEMA-2375": areaRegular(7, 10, 175 / Math.tan(Math.PI / 7), "10", "*A* ≈ 363,39", 363.39),
  "LEMA-2376": areaRegular(8, 5, 50 + 50 * Math.sqrt(2), "5 dm", "*A* = 50 + 50√2 dm²"),
  "LEMA-2377": areaRegular(9, 4, 36 / Math.tan(Math.PI / 9), "4", "*A* ≈ 98,91", 98.91),
  "LEMA-2378": areaRegular(10, 2, 10 / Math.tan(Math.PI / 10), "2", "*A* ≈ 30,78", 30.78),
  "LEMA-2379": areaRegular(11, 4, 44 / Math.tan(Math.PI / 11), "4 mm", "*A* ≈ 149,85 mm²", 149.85),
  "LEMA-2380": areaRegular(12, 2, 24 + 12 * Math.sqrt(3), "2", "*A* = 24 + 12√3"),
};

export const semFigura = {
  "LEMA-2367": "soma dos ângulos internos é conta pura pela fórmula",
  "LEMA-2369": "contagem de diagonais; desenhar as 77 não ajuda",
};
