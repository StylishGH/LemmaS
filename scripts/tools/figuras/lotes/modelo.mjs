import { quadro, perto, dist, angulo, terceiro, meio } from "../desenho.mjs";

export default {
  "LEMA-0070": () => {
    const A = [0, 0], B = [15, 0], C = [0, 8], I = [3, 3], T = [3 + 24 / 17, 3 + 45 / 17];
    perto(dist(B, C), 17, "hipotenusa");
    perto(dist(I, T), 3, "raio até a hipotenusa");
    perto(dist(T, B) + dist(T, C), 17, "T está na hipotenusa");
    const q = quadro([0, 15, 0, 8]);
    q.poli([A, B, C]);
    q.reto(B, A, C);
    q.circ(I, 3, "pede");
    q.seg(I, [3, 0], "pede");
    q.ponto(I, "pede");
    q.txt([3, 1.5], "*r*", "d", "pede");
    q.cota(A, B, "15", C);
    q.cota(A, C, "8", B);
    q.seg(I, [0, 3], "sol");
    q.seg(I, T, "sol");
    q.cota(B, C, "17", A, "sol");
    q.txt([1.5, 3], "3", "c", "sol");
    return q.pronta("Triângulo retângulo de catetos 8 e 15 com o círculo inscrito de raio r.");
  },
  "LEMA-1938": () => {
    const V = [0.6, 2.2], P = [1.7, 4.4], Q = [-0.15, 4.45];
    perto(2 * V[0] + 1, -3 * V[0] + 4, "encontro das retas");
    perto(angulo(P, V, Q), 45, "ângulo");
    const q = quadro([-2.2, 4, -0.7, 4.5]);
    q.eixos([-2.2, 4], [-0.7, 4.5]);
    q.seg([-0.8, -0.6], P);
    q.seg([1.5, -0.5], Q);
    q.ponto(V);
    q.txt(P, "*y* = 2*x* + 1", "d");
    q.txt([1.3, 0.8], "*y* = −3*x* + 4", "d");
    q.ang(P, V, Q, "", "pede", 36);
    q.ang(P, V, Q, "*θ*", "pergunta", 36);
    q.ang(P, V, Q, "45°", "sol", 36);
    return q.pronta("Retas y igual a 2x mais 1 e y igual a menos 3x mais 4, com o ângulo agudo entre elas marcado.");
  },
};
