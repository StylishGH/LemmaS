// Ângulos de 37° e 53°: tudo desenhado no triângulo 3, 4, 5, em que eles valem 36,87° e 53,13°.
import assert from "node:assert/strict";
import { quadro, perto, dist, angulo, polar } from "../desenho.mjs";
import { seta, G } from "../trigo.mjs";

/** Triângulo retângulo na escala k do 3, 4, 5, com o ângulo g na base. */
const tri345 = ({ g, k, base, altura, hip, alt }) => () => {
  const [x, y] = g === 37 ? [4 * k, 3 * k] : [3 * k, 4 * k], A = [0, 0], B = [x, 0], C = [x, y], m = [(2 * x) / 3, y / 3];
  assert.equal(Math.round(angulo(B, A, C)), g); perto(dist(A, C), 5 * k, "hipotenusa");
  const q = quadro([0, x, 0, y], { borda: 72, alto: 320 });
  q.poli([A, B, C]); q.reto(A, B, C); q.ang(B, A, C, `${g}°`, "dado", 34);
  for (const [p, r, v] of [[A, B, base], [B, C, altura], [A, C, hip]])
    if (typeof v === "string") q.cota(p, r, v, m);
    else if (v) { perto(dist(p, r), v[1], v[0]); q.seg(p, r, "pede"); q.cota(p, r, v[2], m, "pergunta"); q.cota(p, r, v[0], m, "sol"); }
  return q.pronta(alt);
};

export default {
  "LEMA-3001": () => {
    const A = [0, 0], B = [8, 0], C = [8, 6], g = angulo(B, A, C), M = [4, 3];
    assert.equal(Math.round(g), 37); perto(50 * Math.sin(g * G), 30, "componente");
    const q = quadro([0, 8, -0.6, 6.4], { borda: 40, alto: 320 }), k = 0.06, u = (r) => polar(M, r, g), v = (p) => polar(p, 1.3, 90 + g), c = polar(M, 0.65, 90 + g);
    q.poli([A, B, C]); q.reto(A, B, C); q.ang(B, A, C, "37°", "dado", 40);
    q.linha([u(-0.9), v(u(-0.9)), v(u(0.9)), u(0.9)]);
    seta(q, c, [c[0], c[1] - 50 * k]); q.txt([c[0], c[1] - 50 * k], "50 N", "d", "dado", 2, -2);
    const p = polar(c, 30 * k, 180 + g); seta(q, c, p, "pede"); q.txt(p, "?", "ce", "pergunta"); q.txt(p, "≈ 30 N", "ce", "sol");
    q.seg(p, [c[0], c[1] - 50 * k], "dado", "tracejo fino");
    return q.pronta("Bloco num plano inclinado de 37 graus, com o peso de 50 N para baixo e a componente paralela ao plano em vermelho.");
  },
  "LEMA-3002": tri345({ g: 37, k: 2, hip: "10 m", base: ["≈ 8 m", 8, "?"], alt: "Rampa de 10 m com 37 graus no chão e a distância horizontal em vermelho." }),
  "LEMA-3003": tri345({ g: 37, k: 10, base: "40 m", altura: ["≈ 30 m", 30, "*h*"], alt: "Prédio de altura h visto sob 37 graus a 40 m da base." }),
  "LEMA-3004": tri345({ g: 53, k: 1, hip: "5 m", altura: ["≈ 4 m", 4, "*h*"], alt: "Escada de 5 m encostada na parede, com 53 graus no chão e altura h." }),
  "LEMA-3005": () => {
    const A = [0, 0], B = [6, 0], C = [3, 4], m = [3, 4 / 3];
    assert.equal(Math.round(angulo(B, A, C)), 53); perto(dist(A, C), 5, "lado"); perto(dist(B, C), 5, "terceiro lado");
    const q = quadro([0, 6, 0, 4], { borda: 44, alto: 290 });
    q.poli([A, B, C]); q.ang(B, A, C, "53°", "dado", 28); q.cota(A, B, "6", m); q.cota(A, C, "5", m);
    q.seg(B, C, "pede"); q.cota(B, C, "*c*", m, "pergunta"); q.cota(B, C, "≈ 5", m, "sol");
    return q.pronta("Triângulo com lados 5 e 6 formando 53 graus e o terceiro lado em vermelho.");
  },
  "LEMA-3006": tri345({ g: 53, k: 2, base: "6 m", altura: ["≈ 8 m", 8, "*h*"], alt: "Poste de altura h com sombra de 6 m e o sol a 53 graus." }),
};
