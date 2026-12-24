import { angulo, area, cruz, dist, encontro, meio, perto, polar, quadro, terceiro } from "../desenho.mjs";

export default {
  "LEMA-0022": () => {
    const B = [0, 0], A = [7, 0], C = terceiro(B, A, 5, 3), D = meio(B, C, 3 / 5), E = meio(C, A, 1 / 3);
    const P = encontro(A, D, B, E), F = encontro(C, P, A, B);
    perto(dist(B, C), 5, "BC");
    perto(dist(C, A), 3, "CA");
    perto(dist(C, E), 1, "CE");
    perto(dist(A, F), 4, "AF");
    perto(cruz(C, P, F), 0, "C, P e F alinhados");
    const q = quadro([0, 7, 0, C[1]], { borda: 48 });
    q.poli([A, B, C]);
    q.seg(A, D);
    q.seg(B, E);
    q.seg(C, F);
    q.ponto(P);
    q.seg(A, F, "pede", "grosso");
    q.txt(A, "*A*", "bd", "dado", -4, -2);
    q.txt(B, "*B*", "be", "dado", 4, -2);
    q.txt(C, "*C*", "c");
    q.txt(D, "*D*", "ce");
    q.txt(E, "*E*", "cd");
    q.txt(F, "*F*", "b");
    q.cota(B, D, "3", A);
    q.cota(D, C, "2", A);
    q.cota(C, E, "1", B);
    q.cota(E, A, "2", B);
    q.txt([3.5, 0], "*AB* = 7", "b", "dado", 0, 23);
    q.cota(A, F, "?", C, "pergunta");
    q.cota(A, F, "4", C, "sol");
    return q.pronta("Triângulo ABC de lados 7, 5 e 3 com três cevianas que se cruzam em um ponto.");
  },
  "LEMA-0083": () => {
    const A = [0, 0], B = [8, 0], D = polar(A, 3, 60), C = terceiro(D, B, 8, 5);
    perto(dist(B, C), 5, "BC");
    perto(dist(C, D), 8, "CD");
    perto(angulo(B, C, D), 60, "ângulo C");
    perto(area([A, B, C, D]), 16 * Math.sqrt(3), "área");
    const q = quadro([0, C[0], 0, C[1]]);
    q.poli([A, B, C, D]);
    q.ang(B, A, D, "60°", "dado", 20);
    q.ang(B, C, D, "60°", "dado", 20);
    q.txt(A, "*A*", "be");
    q.txt(B, "*B*", "bd");
    q.txt(C, "*C*", "cd");
    q.txt(D, "*D*", "ce");
    q.cota(A, B, "8", C);
    q.cota(B, C, "5", A);
    q.cota(C, D, "8", A);
    q.cota(D, A, "3", B);
    const M = meio(B, D);
    q.txt(M, "*K* = ?", "m", "pergunta");
    q.txt(M, "16√3", "m", "sol");
    return q.pronta("Quadrilátero ABCD de lados 8, 5, 8 e 3 com ângulos de 60 graus em A e em C.");
  },
};
