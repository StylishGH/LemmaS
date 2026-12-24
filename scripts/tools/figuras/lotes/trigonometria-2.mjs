import { quadro, polar, perto, dist, angulo, terceiro, meio, pe, area, circuncentro, incentro } from "../desenho.mjs";
import { nome, seta, rotulo, G, O, tg, sen, cos } from "../trigo.mjs";

const caixa = (ps, m = 0) => { const x = ps.map((p) => p[0]), y = ps.map((p) => p[1]); return [Math.min(...x) - m, Math.max(...x) + m, Math.min(...y) - m, Math.max(...y) + m]; };
const centro = (ps) => ps.reduce((a, p) => [a[0] + p[0] / ps.length, a[1] + p[1] / ps.length], [0, 0]);
/** Triângulo ABC com os nomes nos vértices. */
const tri = (A, B, C, mais, alt, { extra = [], alto = 270, nomes = true, borda = 38 } = {}) => {
  const q = quadro(caixa([A, B, C, ...extra]), { alto, borda }), m = centro([A, B, C]);
  q.poli([A, B, C]);
  if (nomes) { nome(q, A, m, "*A*"); nome(q, B, m, "*B*"); nome(q, C, m, "*C*"); }
  mais(q, m);
  return q.pronta(alt);
};
/** Dois lados p e q que saem do mesmo vértice com um ângulo; pede a área ou o terceiro lado. */
const doisLados = ({ a, b, g, ta = String(a), tb = String(b), areaCerta, terceiroLado, alt, raio = 24, em }) => () => {
  const V = [0, 0], A = [a, 0], B = polar(V, b, g);
  if (areaCerta) perto(area([V, A, B]), areaCerta, "área");
  if (terceiroLado) perto(dist(A, B), terceiroLado[1], "terceiro lado");
  return tri(V, A, B, (q, m) => {
    if (areaCerta) q.regiao([V, A, B]);
    q.cota(V, A, ta, m); q.cota(V, B, tb, m);
    if (g === 90) q.reto(A, V, B); else { q.ang(A, V, B, em ? "" : `${g}°`, "dado", raio); if (em) rotulo(q, V, ...em, `${g}°`); }
    if (terceiroLado) { q.seg(A, B, "pede"); q.cota(A, B, "?", m, "pergunta"); q.cota(A, B, terceiroLado[0], m, "sol"); }
  }, alt, { nomes: false });
};
/** Triângulo retângulo com ângulo na base: hipotenusa ou cateto dado, outro lado pedido. */
const retangulo = ({ x, y, g, base, altura, hip, alt, desenha }) => () => {
  const A = [0, 0], B = [x, 0], C = [x, y];
  perto(angulo(B, A, C), g, "ângulo");
  const q = quadro([0, x, 0, y], { borda: 72, alto: 320 }), m = centro([A, B, C]);
  desenha?.(q, A, B, C);
  q.poli([A, B, C]); q.reto(A, B, C); q.ang(B, A, C, `${g}°`, "dado", 34);
  for (const [p, r, v] of [[A, B, base], [B, C, altura], [A, C, hip]]) if (typeof v === "string") q.cota(p, r, v, m); else if (v) { perto(dist(p, r), v[1], v[0]); q.seg(p, r, "pede"); q.cota(p, r, v[2] ?? "?", m, "pergunta"); q.cota(p, r, v[0], m, "sol"); }
  return q.pronta(alt);
};
const r2 = Math.SQRT2, r3 = Math.sqrt(3);
/** Eixos com uma reta de inclinação g pelo ponto p. */
const reta = ({ g, p, cx, cy, tp, lp = "cd", de, ate, alt, mais, c = "dado", vert, em }) => () => {
  const q = quadro([...cx, ...cy], { alto: 290, borda: 30 }), f = (x) => [x, p[1] + (x - p[0]) * tg(g)];
  q.eixos(cx, cy); q.seg(f(de), f(ate), c); if (tp) { q.ponto(p); q.txt(p, tp, lp); }
  if (g) { const X = vert ?? [p[0] - p[1] / tg(g), 0]; q.ang([X[0] + 1, 0], X, [X[0] + Math.cos(g * G), Math.sin(g * G)], g === 150 ? "" : `${g}°`, "dado", 26); if (g === 150) rotulo(q, X, 32, 50, `${g}°`); }
  mais?.(q, f);
  return q.pronta(alt);
};
/** Vetor de módulo m com ângulo g e a projeção pedida. */
const vetor = ({ m, g, tm, eixo, valor, alt }) => () => {
  const V = polar(O, m, g), q = quadro([Math.min(0, V[0]) - m * 0.12, Math.max(0, V[0]) + m * (g > 90 ? 0.25 : 0.15), -m * 0.08, V[1] + m * 0.15], { alto: 280, borda: 30 });
  perto(eixo === "x" ? V[0] : V[1], valor[1], "componente");
  q.eixos([Math.min(0, V[0]) - m * 0.12, Math.max(0, V[0]) + m * (g > 90 ? 0.25 : 0.15)], [-m * 0.08, V[1] + m * 0.15]);
  seta(q, O, V); q.cota(O, V, tm, [V[0] / 2, 0]); q.ang([1, 0], O, V, g > 90 ? "" : `${g}°`, "dado", 28); if (g > 90) rotulo(q, O, 28, 54, `${g}°`);
  q.seg(V, [V[0], 0], "dado", "tracejo fino"); q.seg(V, [0, V[1]], "dado", "tracejo fino");
  if (eixo === "x") { seta(q, O, [V[0], 0], "pede"); q.txt([V[0] / 2, 0], valor[2], "b", "pergunta"); q.txt([V[0] / 2, 0], valor[0], "b", "sol"); }
  else { seta(q, O, [0, V[1]], "pede"); q.txt([0, V[1] * 0.62], valor[2], g > 90 ? "d" : "e", "pergunta"); q.txt([0, V[1] * 0.62], valor[0], g > 90 ? "d" : "e", "sol"); }
  return q.pronta(alt);
};
const forca = (F, d, sentido, valor, alt) => () => {
  const q = quadro([-4, 7, -0.6, 3.2], { alto: 200 }), B = [[-1, 0], [1, 0], [1, 1.4], [-1, 1.4]];
  perto(F * d * sentido, valor, "trabalho");
  q.seg([-4, 0], [7, 0], "dado", "apoio"); q.poli(B); seta(q, [sentido, 0.9], [sentido * 3.4, 0.9]); q.txt([sentido * 2.3, 0.9], `${F} N`, "c");
  seta(q, [sentido < 0 ? 1.8 : -1, 2.4], [sentido < 0 ? 6 : 4, 2.4], "dado", "fino"); q.txt([sentido < 0 ? 3.9 : 1.5, 2.4], `${d} m`, "c");
  return q.pronta(alt);
};
const T131415 = () => { const B = [0, 0], C = [13, 0]; return [terceiro(B, C, 15, 14), B, C]; };

export default {
  "LEMA-1841": () => { const A = [0, 0], C = [2, 2], B = [3, 0]; perto(tg(angulo(B, A, C)), 1, "tan A"); perto(tg(angulo(A, B, C)), 2, "tan B"); perto(tg(angulo(A, C, B)), 3, "tan C"); return tri(A, B, C, (q) => { q.ang(B, A, C, "", "dado", 26); q.ang(A, B, C, "", "dado", 26); q.ang(A, C, B, "", "pede", 26); q.txt([0.5, 0.13], "tan = 1", "d"); q.txt([2.7, 0.13], "tan = 2", "e"); q.txt([2.02, 1.62], "?", "b", "pergunta", 0, 2); q.txt([2.02, 1.62], "3", "b", "sol", 0, 2); }, "Triângulo ABC com tangente de A igual a 1, tangente de B igual a 2 e o ângulo C marcado."); },
  "LEMA-1846": () => { const B = [-5, -5 * r3], C = [5, -5 * r3], A = polar(O, 10, 90); perto(angulo(B, A, C), 30, "ângulo"); perto(dist(B, C), 10, "a"); const q = quadro([-10, 10, -10, 10], { alto: 310 }); q.circ(O, 10); q.poli([A, B, C]); q.cota(B, C, "10", [0, -10]); q.ang(B, A, C, "30°", "dado", 48); q.txt(A, "*A*", "c"); q.ponto(O, "pede"); q.seg(O, C, "pede"); q.txt(meio(O, C), "*R*", "be", "pergunta", 4, -4); q.txt(meio(O, C), "10", "be", "sol", 4, -4); return q.pronta("Triângulo com lado 10 oposto a um ângulo de 30 graus, inscrito numa circunferência de raio R."); },
  "LEMA-1847": doisLados({ a: 8, b: 5, g: 60, terceiroLado: ["7", 7], alt: "Triângulo com lados 5 e 8 formando 60 graus e o terceiro lado em vermelho." }),
  "LEMA-1858": () => { const A = [-r3, 0], B = [r3, 0], C = [0, 1]; perto(angulo(A, C, B), 120, "C"); return tri(A, B, C, (q) => { q.ang(B, A, C, "30°", "dado", 40); q.ang(A, B, C, "30°", "dado", 40); q.ang(A, C, B, "120°", "dado", 18); }, "Triângulo ABC com ângulos de 30, 30 e 120 graus."); },
  "LEMA-1863": () => { const C = [0, 0], B = [3, 0], A = polar(C, 1, 60); perto(angulo(B, A, C) - angulo(A, B, C), 2 * Math.atan(r3 / 2) / G, "A menos B"); return tri(A, B, C, (q, m) => { q.cota(C, B, "3", m); q.cota(C, A, "1", m); q.ang(B, C, A, "60°", "dado", 20); q.ang(C, A, B, "", "pede", 18); q.ang(C, B, A, "", "pede", 50); }, "Triângulo com a igual a 3, b igual a 1 e C igual a 60 graus, com os ângulos A e B em vermelho."); },
  "LEMA-2210": () => { const q = quadro([-0.5, 2.4, -0.3, 2.5], { alto: 300 }), a = [0.8, 2.4], b = [2.2, 1.1]; perto(angulo(a, O, b), 45, "diferença"); q.eixos([-0.5, 2.4], [-0.3, 2.5]); q.seg(O, a); q.seg(O, b); q.txt(a, "tan *α* = 3", "d"); q.txt(b, "tan *β* = 1/2", "c", "dado", -14, -6); q.ang(b, O, a, "*α* − *β*", "pergunta", 62); q.ang(b, O, a, "45°", "sol", 62); q.ang([1, 0], O, b, "*β*", "dado", 80); return q.pronta("Duas retas pela origem com inclinações alfa e beta e o ângulo entre elas em vermelho."); },
  "LEMA-2230": () => { const A = [0, 0], B = [1, 0], C = [1, 4 / 3]; perto(dist(A, C) + 4 / 3, 3, "soma"); const q = quadro([0, 1, 0, 4 / 3], { alto: 300 }), m = centro([A, B, C]); q.poli([A, B, C]); q.reto(A, B, C); q.ang(B, A, C, "*x*", "dado", 28); q.cota(A, B, "1", m); q.cota(A, C, "sec *x*", m); q.seg(B, C, "pede"); q.cota(B, C, "tan *x*", m, "pergunta"); q.cota(B, C, "4/3", m, "sol"); return q.pronta("Triângulo retângulo com cateto 1 junto do ângulo x, cateto oposto tangente de x e hipotenusa secante de x."); },
  "LEMA-2231": () => { const A = [0, 0], B = [3, 0], C = [3, 4]; perto(dist(A, C), 5, "hipotenusa"); const q = quadro([0, 3, 0, 4], { alto: 300 }), m = centro([A, B, C]); q.poli([A, B, C]); q.reto(A, B, C); q.ang(B, A, C, "*x*", "dado", 28); q.cota(A, B, "3", m); q.cota(B, C, "4", m); q.cota(A, C, "5", m, "sol"); return q.pronta("Triângulo retângulo com ângulo agudo x, cateto adjacente 3 e cateto oposto 4."); },
  "LEMA-2232": doisLados({ a: 10, b: 6, g: 150, raio: 16, em: [22, 40], areaCerta: 15, alt: "Triângulo com lados 6 e 10 formando 150 graus." }),
  "LEMA-2236": () => { const A = [0, 0], B = [6, 0], C = [6, 6 * tg(10)]; perto(angulo(A, C, B), 80, "ângulo"); perto(tg(10) * tg(80), 1, "produto"); const q = quadro([0, 6, 0, 1.06]); q.poli([A, B, C]); q.reto(A, B, C); q.ang(B, A, C, "", "dado", 90); q.txt([1.95, 0.17], "10°", "d"); q.ang(A, C, B, "", "dado", 18); q.txt(C, "80°", "c"); q.cota(A, B, "*a*", C); q.cota(B, C, "*b*", A); return q.pronta("Triângulo retângulo com ângulos agudos de 10 e 80 graus e catetos a e b."); },
  "LEMA-2245": () => { const A = [0, 0], B = [10, 0], b = (10 * sen(40)) / sen(60), a = (10 * sen(80)) / sen(60), C = terceiro(A, B, b, a); perto(angulo(B, A, C), 80, "A"); perto(a + b, 20 * cos(20), "soma"); return tri(A, B, C, (q, m) => { q.cota(A, B, "10", m); q.ang(B, A, C, "80°", "dado", 22); q.ang(A, B, C, "40°", "dado", 28); q.ang(A, C, B, "60°", "dado", 24); q.seg(A, C, "pede"); q.seg(B, C, "pede"); q.cota(A, C, "*b*", m, "pede"); q.cota(B, C, "*a*", m, "pede"); }, "Triângulo com ângulos de 80, 40 e 60 graus, lado c igual a 10 e os lados a e b em vermelho.", { alto: 300 }); },
  "LEMA-2246": () => { const C = [0, 0], B = [9, 0], A = [-6, 8], H = [-6, 0]; perto(dist(A, C), 10, "b"); perto(dist(A, B), 17, "c"); perto(cos(angulo(A, B, C)), 15 / 17, "cos B"); return tri(A, B, C, (q, m) => { q.cota(A, C, "10", m, "dado", 12, 0.4); q.cota(A, B, "17", m); q.seg(B, C, "pede"); q.cota(B, C, "*a*", m, "pergunta"); q.cota(B, C, "9", m, "sol"); q.seg(A, H, "sol", "tracejo"); q.seg(H, C, "sol", "tracejo"); q.reto(A, H, C, "sol"); q.txt([-3, 0], "6", "b", "sol"); }, "Triângulo com b igual a 10, c igual a 17, ângulo C obtuso e o lado a em vermelho.", { extra: [H] }); },
  "LEMA-2247": doisLados({ a: 15, b: 12, g: 30, ta: "15 m", tb: "12 m", areaCerta: 45, raio: 40, alt: "Terreno triangular com lados de 12 m e 15 m formando 30 graus." }),
  "LEMA-2248": () => { const [A, B, C] = T131415(); perto(area([A, B, C]), 84, "área"); return tri(A, B, C, (q, m) => { q.regiao([A, B, C]); q.cota(B, C, "13", m); q.cota(A, B, "15", m); q.cota(A, C, "14", m); }, "Triângulo de lados 13, 14 e 15 pintado.", { nomes: false }); },
  "LEMA-2249": () => { const A = [0, 0], B = [12, 0], C = [0, 5], I = incentro(A, B, C); perto(I[1], 2, "raio"); return tri(A, B, C, (q, m) => { q.reto(B, A, C); q.cota(A, B, "12", m); q.cota(A, C, "5", m); q.cota(B, C, "13", m); q.circ(I, 2, "pede"); q.ponto(I, "pede"); q.seg(I, [I[0], 0], "pede"); q.txt([I[0], 1], "*r*", "d", "pergunta"); q.txt([I[0], 1], "2", "d", "sol"); }, "Triângulo de lados 5, 12 e 13 com a circunferência inscrita de raio r.", { nomes: false }); },
  "LEMA-2250": () => { const [A, B, C] = T131415(), o = circuncentro(A, B, C), R = dist(o, A); perto(R, 65 / 8, "raio"); const q = quadro([o[0] - R, o[0] + R, o[1] - R, o[1] + R], { alto: 310 }), m = centro([A, B, C]); q.circ(o, R); q.poli([A, B, C]); q.cota(B, C, "13", [m[0], -9], "dado", 15, 0.7); q.cota(A, B, "15", m, "dado", 13, 0.5); q.cota(A, C, "14", m, "dado", 13, 0.5); q.ponto(o, "pede"); q.seg(o, B, "pede"); q.txt(meio(o, B), "*R*", "bd", "pergunta", -4, -3); q.txt(meio(o, B), "65/8", "bd", "sol", -4, -3); return q.pronta("Triângulo de lados 13, 14 e 15 inscrito numa circunferência de raio R."); },
  "LEMA-2251": () => { const [A, B, C] = T131415(), I = incentro(A, B, C), T = pe(I, A, B); perto(tg(angulo(B, A, C) / 2), 0.5, "tangente"); perto(dist(I, T), 4, "raio"); perto(dist(A, T), 8, "tangência"); return tri(A, B, C, (q, m) => { q.cota(B, C, "13", m); q.cota(A, B, "15", m); q.cota(A, C, "14", m); q.ang(B, A, I, "", "pede", 40); q.seg(A, I, "pede", "fino"); q.seg(I, T, "sol"); q.reto(A, T, I, "sol"); q.txt(meio(I, T), "4", "b", "sol", 4, 0); q.ponto(I, "pede"); }, "Triângulo de lados 13, 14 e 15 com a bissetriz do ângulo A e a metade dele em vermelho.", { alto: 310 }); },
  "LEMA-2256": forca(50, 4, 1, 200, "Bloco puxado por uma força de 50 N no mesmo sentido do deslocamento de 4 m."),
  "LEMA-2257": reta({ g: 0, p: [2, 7], cx: [-1.5, 8.5], cy: [-1, 8.5], tp: "(2, 7)", lp: "b", de: -1, ate: 8, c: "pede", alt: "Reta horizontal que passa pelo ponto (2, 7).", mais: (q) => q.txt([6, 7], "*y* = 7", "c", "sol") }),
  "LEMA-2258": retangulo({ x: 3 * r3, y: 3, g: 30, hip: "6 m", altura: ["3 m", 3, "*h*"], alt: "Escada de 6 m encostada na parede, com 30 graus no chão e altura h." }),
  "LEMA-2259": retangulo({ x: 5 * r3, y: 5, g: 30, hip: "10 m", base: ["5√3 m", 5 * r3], alt: "Cabo esticado de 10 m a 30 graus do solo, com a projeção no solo em vermelho." }),
  "LEMA-2260": retangulo({ x: 30, y: 10 * r3, g: 30, base: "30 m", altura: ["10√3 m", 10 * r3, "*h*"], alt: "Topo de um prédio de altura h visto sob 30 graus a 30 m da base." }),
  "LEMA-2261": retangulo({ x: 4 * r2, y: 4 * r2, g: 45, hip: "8 m", altura: ["4√2 m", 4 * r2, "*h*"], alt: "Rampa de 8 m que sobe a 45 graus e vence uma altura h." }),
  "LEMA-2262": vetor({ m: 10, g: 45, tm: "10 N", eixo: "x", valor: ["5√2 N", 5 * r2, "?"], alt: "Força de 10 N a 45 graus do eixo horizontal, com a componente horizontal em vermelho." }),
  "LEMA-2263": retangulo({ x: 9, y: 9, g: 45, altura: "9 m", base: ["9 m", 9, "*s*"], alt: "Poste de 9 m com o sol a 45 graus e a sombra s no chão." }),
  "LEMA-2264": () => { const A = [0, 0], B = [8, 0], C = [4, 4 * r3], M = [4, 0]; perto(dist(A, C), 8, "lado"); return tri(A, B, C, (q, m) => { q.cota(A, C, "8", m); q.cota(B, C, "8", m); q.cota(A, B, "8", m); q.seg(C, M, "pede"); q.reto(B, M, C, "pede"); q.txt([4, 3], "*h*", "e", "pergunta"); q.txt([4, 3], "4√3", "e", "sol"); q.ang(B, A, C, "60°", "sol", 24); }, "Triângulo equilátero de lado 8 com a altura h em vermelho.", { nomes: false }); },
  "LEMA-2265": () => { const u = [6, 0], v = polar(O, 5, 60), q = quadro([0, 6, 0, v[1]], { alto: 270 }); perto(u[0] * v[0], 15, "escalar"); seta(q, O, u); seta(q, O, v); q.cota(O, u, "6", v); q.cota(O, v, "5", u); q.ang(u, O, v, "60°", "dado", 28); q.txt(u, "*u*", "c", "dado", -4); q.txt(v, "*v*", "d"); q.seg(v, [v[0], 0], "sol", "tracejo fino"); q.txt([v[0], v[1] / 2 + 0.6], "projeção 5/2", "d", "sol", -4); return q.pronta("Vetores u e v de módulos 6 e 5 formando 60 graus."); },
  "LEMA-2266": reta({ g: 60, p: [0, 0], cx: [-1.5, 6.5], cy: [-1, 8.2], de: -0.5, ate: 4.5, alt: "Reta pela origem com inclinação de 60 graus e o ponto de abscissa 4.", mais: (q) => { const P = [4, 4 * r3]; q.seg([4, 0], P, "pede"); q.ponto(P, "pede"); q.txt([4, 0], "4", "b"); q.txt([4, 3], "?", "d", "pergunta"); q.txt([4, 3], "4√3", "d", "sol"); } }),
  "LEMA-2267": doisLados({ a: 8, b: 7, g: 90, areaCerta: 28, alt: "Triângulo retângulo com lados 7 e 8 formando 90 graus." }),
  "LEMA-2268": doisLados({ a: 12, b: 9, g: 90, terceiroLado: ["15", 15], alt: "Triângulo retângulo de catetos 9 e 12 com a hipotenusa em vermelho." }),
  "LEMA-2269": () => { const q = quadro([-1, 6, -1, 6.5], { alto: 290, borda: 30 }); q.eixos([-1, 6], [-1, 6.5]); q.seg([3, -0.8], [3, 6.3]); q.ponto([3, 1]); q.ponto([3, 5]); q.txt([3, 1], "(3, 1)", "d", "dado", 6, -4); q.txt([3, 5], "(3, 5)", "d"); q.reto([4, 0], [3, 0], [3, 1], "sol"); q.txt([3, 0], "90°", "bd", "sol"); return q.pronta("Reta vertical que passa pelos pontos (3, 1) e (3, 5)."); },
  "LEMA-2270": doisLados({ a: 10, b: 4, g: 120, areaCerta: 10 * r3, alt: "Triângulo com lados 4 e 10 formando 120 graus." }),
  "LEMA-2271": doisLados({ a: 5, b: 3, g: 120, terceiroLado: ["7", 7], alt: "Triângulo com lados 3 e 5 formando 120 graus e o terceiro lado em vermelho." }),
  "LEMA-2272": reta({ g: 120, p: [1, 0], cx: [-1.6, 3], cy: [-0.8, 3], tp: "(1, 0)", lp: "be", de: -0.7, ate: 1.4, alt: "Reta de inclinação 120 graus que passa pelo ponto (1, 0)." }),
  "LEMA-2273": () => { const A = [0, 0], B = [6, 0], D = polar(A, 4, 135), C = [D[0] + 6, D[1]]; perto(area([A, B, C, D]), 12 * r2, "área"); const q = quadro(caixa([A, B, C, D]), { alto: 260, borda: 50 }), m = centro([A, B, C, D]); q.regiao([A, B, C, D]); q.poli([A, B, C, D]); q.cota(A, B, "6", m); q.cota(A, D, "4", m); q.ang(B, A, D, "135°", "dado", 24); const H = [D[0], 0]; q.seg(D, H, "sol", "tracejo"); q.seg(H, A, "sol", "tracejo fino"); q.txt([D[0], D[1] / 2], "2√2", "e", "sol", 6); return q.pronta("Paralelogramo de lados 6 e 4 com um ângulo de 135 graus."); },
  "LEMA-2274": doisLados({ a: 3, b: r2, g: 135, tb: "√2", terceiroLado: ["√{17}", Math.sqrt(17)], alt: "Triângulo com lados raiz de 2 e 3 formando 135 graus e o terceiro lado em vermelho." }),
  "LEMA-2275": reta({ g: 135, p: [0, 5], cx: [-1.5, 7.5], cy: [-1.2, 6.5], tp: "(0, 5)", de: -1, ate: 5.9, vert: [5, 0], alt: "Reta de inclinação 135 graus que corta o eixo y em (0, 5).", mais: (q) => { q.ponto([5, 0], "pede"); q.txt([5, 0], "?", "be", "pergunta"); q.txt([5, 0], "(5, 0)", "be", "sol"); } }),
  "LEMA-2276": vetor({ m: 200, g: 150, tm: "200 km", eixo: "y", valor: ["100 km", 100, "?"], alt: "Voo de 200 km num rumo de 150 graus, com o deslocamento no eixo y em vermelho." }),
  "LEMA-2277": vetor({ m: 8, g: 150, tm: "8", eixo: "x", valor: ["−4√3", -4 * r3, "?"], alt: "Vetor de módulo 8 a 150 graus do eixo x, com a componente em x em vermelho." }),
  "LEMA-2278": reta({ g: 150, p: [0, 0], cx: [-5, 8], cy: [-5, 4], de: -5, ate: 7.5, alt: "Reta pela origem com inclinação de 150 graus e o ponto de abscissa 6.", mais: (q) => { const P = [6, -2 * r3]; q.seg([6, 0], P, "pede"); q.ponto(P, "pede"); q.txt([6, 0], "6", "c"); q.txt([6, -1.6], "?", "d", "pergunta"); q.txt([6, -1.6], "−2√3", "d", "sol"); } }),
  "LEMA-2280": forca(30, 5, -1, -150, "Bloco que se desloca 5 m para a direita com uma força de 30 N para a esquerda."),
};
export const semFigura = { "LEMA-2255": "o ângulo é zero e a componente pedida some: não sobra figura" };
