import { perto } from "../desenho.mjs";
import { cena, faces, arestas, volume, superficie, caixa, poligono, d3, area3, entre, media, peNoPlano, integral, soma, mul, uni, dif, esc, vet } from "../solido.mjs";

const O = [0, 0, 0], PI = Math.PI;
const canto = (a, b, c) => [[a, 0, 0], [0, b, 0], [0, 0, c]];
const nomes = (s, [A, B, C], o = "c") => { s.txt(A, "*A*", "be"); s.txt(B, "*B*", "bd"); s.txt(C, "*C*", "c"); o === "O" ? s.txt(O, "*O*", "ce", "dado", -26, -4) : s.txt(O, "*O*", o === "c" ? "ce" : o); };
/** Tetraedro trirretângulo visto de frente para a face inclinada. */
const trirretangulo = (a, b, c, medidas, mais, alt, op = {}) => () => cena({ az: 40, el: 24, alto: 330, ...op }, (s) => {
  const [A, B, C] = canto(a, b, c);
  s.poliedro([O, A, B, C]);
  nomes(s, [A, B, C], op.vertice);
  if (medidas) { s.cota(O, A, medidas[0], B); s.cota(O, B, medidas[1], A); s.txt(entre(O, C, 0.45), medidas[2], "d"); }
  mais?.(s, A, B, C);
  return alt;
});
/** O mesmo tetraedro visto por trás, com as três faces retas à mostra. */
const porTras = (a, b, c, [ab, bc, ca], mais, alt) => () => cena({ az: 225, el: -28, alto: 320 }, (s) => {
  const [A, B, C] = canto(a, b, c), V = [O, A, B, C];
  s.poliedro(V);
  s.txt(A, "*A*", "bd"); s.txt(B, "*B*", "be"); s.txt(C, "*C*", "c"); s.txt(O, "*O*", "b", "dado", 0, 2);
  mais(s, A, B, C, (p, q, t, cor) => s.txt(media([O, p, q]), t, "m", cor));
  return alt;
});
const piramide = (l, h) => [...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [(x * l) / 2, (y * l) / 2, 0]), [0, 0, h]];
const tetra = (a) => [...poligono(3, a / Math.sqrt(3), 0, 210), [0, 0, a * Math.sqrt(2 / 3)]];
const toro = (R, r, alt, desce = -1) => () => cena({ el: 48, alto: 300 }, (s) => {
  s.toro(R, r);
  s.seg([0, 0, -r * 1.2], [0, 0, r * 2.2], "dado", "apoio");
  s.regiao(Array.from({ length: 60 }, (_, i) => [R + r * Math.cos((i * PI) / 30), 0, r * Math.sin((i * PI) / 30)]));
  s.circulo([R, 0, 0], r, [1, 0, 0], [0, 0, 1], "dado", "fino");
  s.seg(O, [R, 0, 0], "dado", "tracejo fino");
  s.ponto([R, 0, 0]);
  s.seg([R, 0, 0], [R + r, 0, 0], "dado", "fino");
  s.txt([R / 2 - r / 4, 0, 0], String(R), "b");
  s.txt([R + r / 2, 0, 0], String(r), "b", "dado", 0, desce);
  return alt;
});

export default {
  "LEMA-1896": () => {
    const f = (1 + Math.sqrt(5)) / 2, V = [];
    for (const [a, b, c] of [[0, 1, 3 * f], [1, 2 + f, 2 * f], [f, 2, 2 * f + 1]]) for (const i of a ? [1, -1] : [1]) for (const j of [1, -1]) for (const k of [1, -1]) V.push([a * i, b * j, c * k], [c * k, a * i, b * j], [b * j, c * k, a * i]);
    const F = faces(V), hexa = F.filter((x) => x.v.length === 6);
    perto(V.length, 60, "vértices"); perto(arestas(F).size, 90, "arestas"); perto(F.length, 32, "faces"); perto(hexa.length, 20, "hexágonos");
    return cena({ az: -80, el: 14, alto: 300 }, (s) => {
      for (const x of hexa) if (esc(x.n, s.olho) > 0) s.regiao(x.v.map((i) => V[i]), "sol");
      s.poliedro(V, "dado", "fino", false);
      return "Fulereno de 60 vértices, como uma bola de futebol, com faces pentagonais e hexagonais.";
    });
  },
  "LEMA-1897": () => { const [A, B, C] = canto(3, 4, 12); perto(area3(A, B, C), 6 * Math.sqrt(26), "área"); return trirretangulo(3, 4, 12, ["3", "4", "12"], (s) => s.regiao([A, B, C]), "Tetraedro de arestas 3, 4 e 12 perpendiculares em O, com a face ABC pintada.")(); },
  "LEMA-1898": () => {
    const r = 3 - Math.sqrt(3), [A, B, C] = canto(6, 6, 6), I = [r, r, r];
    perto(d3(I, peNoPlano(I, A, B, C)), r, "raio até a face inclinada");
    return trirretangulo(6, 6, 6, ["6", "6", "6"], (s) => { s.esfera(I, r, "pede"); s.ponto(I, "pede"); s.seg(I, soma(I, mul(s.dir, r)), "pede"); s.txt(soma(I, mul(s.dir, r / 2)), "*r*", "c", "pede", 0, 3); }, "Tetraedro com três arestas de medida 6 perpendiculares em O e a esfera inscrita de raio r.")();
  },
  "LEMA-1899": () => {
    const ret = (a, b, z) => [[-a / 2, -b / 2, z], [a / 2, -b / 2, z], [a / 2, b / 2, z], [-a / 2, b / 2, z]], V = [...ret(8, 6, 0), ...ret(4, 2, 6)], M = ret(6, 4, 3);
    perto(volume(V), 152, "volume");
    return cena({ az: -62, el: 22, alto: 310 }, (s) => {
      s.poliedro(V);
      s.cota(V[0], V[1], "8", [0, 0, 3]); s.cota(V[1], V[2], "6", [0, 0, 3]);
      s.cota(V[6], V[7], "4", [0, 0, 0]); s.cota(V[7], V[4], "2", [0, 0, 0]);
      s.seg([0, 0, 0], [0, 0, 6], "dado", "tracejo fino"); s.txt([0, 0, 4.4], "6", "e");
      s.regiao(M, "sol"); s.linha([...M, M[0]], "sol", "fino");
      s.txt(entre(M[0], M[1], 0.42), "6", "c", "sol", 0, 3); s.cota(M[1], M[2], "4", [0, 0, 3], "sol");
      return "Sólido de altura 6 com base de baixo 8 por 6 e base de cima 4 por 2.";
    });
  },
  "LEMA-1900": () => {
    perto(integral((z) => 2 * PI * (2 + 0.75 * z) * 1.25, 0, 4), 35 * PI, "área");
    return cena({ el: 18, alto: 320, borda: 58 }, (s) => {
      s.revol((z) => 2 + 0.75 * z, 0, 4, "dado", "apoio");
      s.seg([0, 0, -1], [0, 0, 6], "dado", "apoio"); s.txt([0, 0, 6], "*y*", "c");
      s.seg([2, 0, 0], [5, 0, 4], "dado", "grosso"); s.ponto([2, 0, 0]); s.ponto([5, 0, 4]);
      s.txt([2, 0, 0], "(2, 0)", "bd"); s.txt([5, 0, 4], "(5, 4)", "cd", "dado", -4, 0);
      s.seg([0, 0, 2], [3.5, 0, 2], "sol"); s.ponto([3.5, 0, 2], "sol"); s.txt([1.7, 0, 2], "3,5", "b", "sol");
      return "Segmento de (2, 0) a (5, 4) girando em torno do eixo y e a superfície que ele gera.";
    });
  },
  "LEMA-1905": () => {
    const [A, B, C] = canto(2, 3, 6), H = peNoPlano(O, A, B, C);
    perto(d3(O, H), (3 * Math.sqrt(14)) / 7, "distância");
    return trirretangulo(2, 3, 6, null, (s) => { s.cota(O, A, "2", C); s.cota(O, B, "3", C); s.txt(entre(O, C, 0.5), "6", "d", "dado", -3); s.seg(O, H, "pede"); s.ponto(H, "pede"); s.txt(entre(O, H, 0.6), "*h*", "ce", "pede", 6, 2); }, "Canto de parede com OA igual a 2, OB igual a 3, OC igual a 6 e a distância h de O ao plano ABC.", { az: 60, el: 28, alto: 380, vertice: "cd" })();
  },
  "LEMA-1906": () => {
    const V = piramide(10, 12), r = 10 / 3, I = [0, 0, r], M = [5, 0, 0];
    perto((3 * volume(V)) / superficie(V), r, "raio"); perto(d3(M, V[4]), 13, "apótema"); perto(d3(I, peNoPlano(I, V[1], V[2], V[4])), r, "tangência");
    return cena({ az: -82, el: 24, alto: 350 }, (s) => {
      s.poliedro(V);
      s.esfera(I, r, "pede"); s.ponto(I, "pede"); s.seg(I, soma(I, mul(s.dir, -r)), "pede"); s.txt(soma(I, mul(s.dir, -r / 2)), "*r*", "c", "pede", 0, 2);
      s.seg(I, V[4], "dado", "tracejo fino"); s.txt([0, 0, 7.6], "12", "e", "dado", 5);
      s.cota(V[0], V[1], "10", V[4]);
      s.seg(M, V[4], "sol"); s.txt(entre(M, V[4], 0.45), "13", "d", "sol", 26);
      return "Pirâmide regular de base quadrada de lado 10 e altura 12 com a esfera inscrita de raio r.";
    });
  },
  "LEMA-1907": () => {
    perto(integral((z) => PI * ((6 - 0.75 * z) ** 2 - 9), 0, 4), 48 * PI, "volume");
    return cena({ el: 20, alto: 300, borda: 60 }, (s) => {
      s.revol((z) => 6 - 0.75 * z, 0, 4, "dado", "apoio");
      s.seg([0, 0, -1.6], [0, 0, 6], "dado", "apoio"); s.txt([0, 0, 6], "*y*", "c");
      const T = [[3, 0, 0], [6, 0, 0], [3, 0, 4]];
      s.regiao(T); s.linha([...T, T[0]]);
      s.txt(T[0], "(3, 0)", "be", "dado", 14); s.txt(T[1], "(6, 0)", "d", "dado", -2, 0); s.txt(T[2], "(3, 4)", "cd");
      s.seg([0, 0, 4 / 3], [4, 0, 4 / 3], "sol"); s.ponto([4, 0, 4 / 3], "sol"); s.txt([1.5, 0, 4 / 3], "4", "b", "sol");
      return "Triângulo de vértices (3, 0), (6, 0) e (3, 4) girando em torno do eixo y e o sólido gerado.";
    });
  },
  "LEMA-1908": () => {
    const V = piramide(12, 12), M = V.slice(0, 4).map((v) => entre(v, V[4]));
    perto(volume([...V.slice(0, 4), ...M]), 504, "tronco");
    return cena({ az: -65, el: 18, alto: 320 }, (s) => {
      s.poliedro(V, "dado", "apoio"); s.poliedro([...V.slice(0, 4), ...M]);
      s.regiao(M);
      s.txt([2, -2, 0], "144", "m"); s.txt(M[2], "36", "cd", "sol");
      s.seg(O, V[4], "dado", "tracejo fino"); s.txt([0, 0, 3.4], "6", "e"); s.txt([0, 0, 8.2], "6", "e", "dado", 3);
      return "Pirâmide de altura 12 e base de área 144 cortada por um plano paralelo a 6 da base.";
    });
  },
  "LEMA-1910": () => {
    const a = Math.sqrt((24 * 42) / 32), b = 24 / a, c = 42 / a, [A, B, C] = canto(a, b, c);
    perto(area3(O, B, C), 16, "OBC"); perto(area3(A, B, C), 29, "ABC");
    return porTras(a, b, c, [], (s, p, q, r, t) => { t(p, q, "12"); t(q, r, "16"); t(r, p, "21"); }, "Tetraedro trirretângulo em O com as três faces retas de áreas 12, 16 e 21.")();
  },
  "LEMA-1911": toro(5, 2, "Toro gerado por um círculo de raio 2 com centro a 5 do eixo."),
  "LEMA-1912": () => {
    const [A, B, C] = canto(2, 3, 6), r = 6 / (6 + Math.sqrt(14)), I = [r, r, r];
    perto(d3(I, peNoPlano(I, A, B, C)), r, "raio até a face inclinada");
    return trirretangulo(2, 3, 6, null, (s) => { s.cota(O, A, "2", C); s.cota(O, B, "3", [2, 0, 0]); s.txt(entre(O, C, 0.5), "6", "d"); s.esfera(I, r, "pede"); s.ponto(I, "pede"); s.seg(I, soma(I, mul(s.dir, r)), "pede"); s.txt(soma(I, mul(s.dir, r)), "*r*", "cd", "pede", -6, -2); }, "Tetraedro com arestas 2, 3 e 6 perpendiculares em O e a esfera inscrita de raio r.", { alto: 420, el: 32, vertice: "O" })();
  },
  "LEMA-1913": () => {
    const r = (z) => 6 - (3 * z) / 7;
    perto(integral((z) => PI * r(z) ** 2, 0, 7), 147 * PI, "volume");
    return cena({ el: 18, alto: 300 }, (s) => {
      s.revol(r, 0, 7);
      s.seg(O, [0, 0, 7], "dado", "tracejo fino"); s.txt([0, 0, 3.4], "7", "d");
      s.seg(O, [6, 0, 0], "dado", "tracejo fino"); s.txt([3.4, 0, 0], "6", "c");
      s.seg([0, 0, 7], [3, 0, 7], "dado", "fino"); s.txt([1.5, 0, 7], "3", "c", "dado", 0, 4);
      return "Tronco de cone reto com raios das bases 6 e 3 e altura 7.";
    });
  },
  "LEMA-1914": () => {
    const A = [0, 0], B = [4, 0], C = [0, 3], V = [[...A, 0], [...B, 0], [...C, 0], [...A, 9], [...B, 7], [...C, 11]];
    perto(volume(V), 54, "volume");
    return cena({ az: -50, el: 20, alto: 360 }, (s) => {
      s.poliedro(V); s.regiao(V.slice(3));
      const c = [1.3, 1, 5];
      s.cota(V[0], V[3], "9", c); s.cota(V[1], V[4], "7", c); s.txt(entre(V[2], V[5], 0.45), "11", "e", "dado", 3);
      s.cota(V[0], V[1], "4", c); s.txt(entre(V[1], V[2], 0.5), "5", "cd", "dado", -10, -2); s.txt(entre(V[0], V[2], 0.42), "3", "c", "dado", -4, 3);
      return "Prisma reto de base triangular 3, 4 e 5 cortado por um plano inclinado, com arestas laterais 7, 9 e 11.";
    });
  },
  "LEMA-1915": () => {
    const V = tetra(6), H = 2 * Math.sqrt(6), R = (3 * Math.sqrt(6)) / 2, G = [0, 0, H - R];
    perto(d3(V[0], V[1]), 6, "aresta"); perto(d3(G, V[0]), R, "raio"); perto(V[3][2], H, "altura");
    return cena({ az: -72, el: 14, alto: 340 }, (s) => {
      s.circulo(G, R, s.dir, s.cima, "dado", "apoio");
      s.poliedro(V);
      s.seg(O, V[3], "pede"); s.txt([0, 0, H * 0.62], "*H*", "e", "pede", 3);
      s.seg(G, V[1], "pede"); s.ponto(G, "pede"); s.txt(entre(G, V[1], 0.45), "*R*", "be", "pede", 6, -2);
      s.cota(V[0], V[1], "6", V[3]);
      return "Tetraedro regular de aresta 6 dentro da esfera circunscrita, com a altura H e o raio R.";
    });
  },
  "LEMA-1916": () => {
    perto(integral((z) => 3 * PI * (2 - (2 * z) / 9) ** 2, 0, 9), 36 * PI, "volume");
    return cena({ el: 28, alto: 350 }, (s) => {
      const z = 3.6, r = 2 - (2 * z) / 9;
      s.revol((t) => 2 - (2 * t) / 9, 0, 9);
      s.regiao(Array.from({ length: 60 }, (_, i) => [r * Math.cos((i * PI) / 30), r * Math.sin((i * PI) / 30), z]));
      s.anel(z, r, "dado", "fino");
      s.seg(O, [0, 0, 9], "dado", "tracejo fino"); s.txt([0, 0, 5.3], "9", "d", "dado", -4);
      s.seg(O, [2, 0, 0], "dado", "tracejo fino"); s.txt([1, 0, 0], "2", "c", "dado", 0, 3);
      s.txt([r, 0, z], "seção na cota *z*", "d");
      return "Cone de raio 2 e altura 9 com a seção na cota z pintada.";
    });
  },
  "LEMA-1917": () => {
    const r = (z) => 9 - (5 * z) / 12;
    perto(Math.hypot(5, 12), 13, "geratriz"); perto(Math.abs(5 * 6 - 12 * 9 + 0) / 13, 6, "tangência");
    return cena({ el: 14, alto: 300 }, (s) => {
      s.revol(r, 0, 12);
      s.esfera([0, 0, 6], 6, "pede"); s.ponto([0, 0, 6], "pede"); s.seg([0, 0, 6], [-6, 0, 6], "pede"); s.txt([-3, 0, 6], "*r*", "c", "pede");
      s.seg(O, [9, 0, 0], "dado", "tracejo fino"); s.txt([6.6, 0, 0], "9", "c", "dado", 6, 4);
      s.seg([0, 0, 12], [4, 0, 12], "dado", "fino"); s.txt([2, 0, 12], "4", "c", "dado", 0, -11);
      s.seg([9, 0, 0], [4, 0, 12], "pede"); s.cota([9, 0, 0], [4, 0, 12], "*g*", [0, 0, 6], "pergunta"); s.cota([9, 0, 0], [4, 0, 12], "13", [0, 0, 6], "sol");
      return "Tronco de cone de raios 9 e 4 com uma esfera inscrita de raio r e geratriz g.";
    });
  },
  "LEMA-1918": () => {
    const T = tetra(6), [B, C, D, V] = T, M = entre(V, D), n = (p) => uni(dif(p, M));
    perto(esc(n(B), n(C)), 1 / 3, "cosseno do diedro");
    return cena({ az: 215, el: 20, alto: 330 }, (s) => {
      s.poliedro(T);
      s.txt(V, "*V*", "c");
      for (const [p, q] of [[B, C], [D, B]]) s.ang(p, V, q, "", "dado", 1.3);
      s.txt(entre(V, entre(B, C), 0.4), "60°", "m", "dado", 4, 4); s.txt(media([M, D, B]), "60°", "m", "dado", -1, -20);
      s.seg(M, B, "pede", "fino"); s.seg(M, C, "pede", "fino"); s.ang(B, M, C, "", "pede", 1); s.txt(M, "*A*", "e", "pede", 0, -4);
      return "Triedro de vértice V com as três faces de 60 graus e o ângulo diedro A marcado na aresta da frente.";
    });
  },
  "LEMA-1919": () => {
    const h = 2 * Math.sqrt(3), c = Math.cos(PI / 6), T = [[0, 0, 0], [4, 0, 0], [2, h * c, h / 2]], Q = [T[0], T[1], [2, h * c, 0]], M = [2, 0, 0];
    perto(area3(...T), 4 * Math.sqrt(3), "triângulo"); perto(area3(...Q), 6, "projeção"); perto(d3(T[1], T[2]), 4, "lado");
    return cena({ az: -14, el: 16, alto: 290 }, (s) => {
      const p = [[-0.8, -0.8, 0], [4.8, -0.8, 0], [4.8, 4, 0], [-0.8, 4, 0]];
      s.linha([...p, p[0]], "dado", "apoio");
      s.regiao(Q); s.linha([Q[1], Q[2], Q[0]], "pede");
      s.linha([...T, T[0]]);
      s.seg(T[2], Q[2], "dado", "tracejo fino");
      s.seg(M, T[2], "dado", "tracejo fino"); s.seg(M, Q[2], "dado", "tracejo fino");
      s.ang(Q[2], M, T[2], "", "dado", 1.3); s.txt([2, 1.95, 0.5], "30°", "m", "dado", 19, 0);
      s.cota(T[0], T[1], "4", T[2]);
      return "Triângulo equilátero de lado 4 inclinado 30 graus e a sua projeção no plano horizontal.";
    });
  },
  "LEMA-1920": () => {
    const V = caixa(6, 6, 6), o = [3, 3, 3], C = [[3, 0, 0], [-3, 0, 0], [0, 3, 0], [0, -3, 0], [0, 0, 3], [0, 0, -3]].map((p) => soma(o, p));
    perto(volume(C), 36, "octaedro");
    return cena({ az: -65, el: 20, alto: 310 }, (s) => { s.poliedro(V, "dado", "apoio"); s.poliedro(C); C.forEach((p) => s.ponto(p)); s.cota(V[0], V[1], "6", o); return "Cubo de aresta 6 com o octaedro que liga os centros das seis faces."; });
  },
  "LEMA-1921": () => {
    const a = Math.sqrt(8), b = Math.sqrt(2), c = Math.sqrt(18), [A, B, C] = canto(a, b, c);
    perto(area3(A, B, C), 7, "ABC"); perto(area3(O, C, A), 6, "terceira"); perto(area3(O, B, C), 3, "OBC");
    return porTras(a, b, c, [], (s, p, q, r, t) => { t(p, q, "2"); t(q, r, "3"); t(r, p, "*S*", "pergunta"); t(r, p, "6", "sol"); }, "Tetraedro trirretângulo em O com faces retas de áreas 2, 3 e S. A face inclinada ABC tem área 7.")();
  },
  "LEMA-1922": () => {
    const b = caixa(5, 5, 0).slice(0, 4), V = [...b, ...b.map((p) => soma(p, [4, 0, 8]))];
    perto(volume(V), 200, "volume");
    return cena({ az: -65, el: 16, alto: 310 }, (s) => {
      s.poliedro(V); s.regiao(b);
      s.cota(V[0], V[1], "5", [4, 2, 4]); s.cota(V[1], V[2], "5", [0, 3, 0], "dado", 13, 0.6);
      const t = V[5], q = [t[0], t[1], 0];
      s.seg(t, q, "dado", "tracejo fino"); s.seg(V[1], q, "dado", "apoio"); s.reto(V[1], q, t, "dado", 0.6); s.txt(entre(q, t, 0.4), "8", "d");
      return "Prisma oblíquo de base quadrada de lado 5 e altura 8.";
    });
  },
  "LEMA-1923": () => {
    const A = O, P = [0, 0, 12], B = [0, -5, 0];
    perto(d3(P, B), 13, "distância");
    return cena({ az: -35, el: 24, alto: 330 }, (s) => {
      const p = [[-7, -8, 0], [7, -8, 0], [7, 4, 0], [-7, 4, 0]];
      s.linha([...p, p[0]], "dado", "apoio"); s.txt([5.6, 2.6, 0], "*α*", "m");
      s.seg([-7, -5, 0], [7, -5, 0]); s.txt([7, -5, 0], "*t*", "bd", "dado", -6, 0);
      s.seg(A, P); s.seg(A, B); s.reto(P, A, B, "dado", 1); s.reto(A, B, [7, -5, 0], "dado", 1);
      s.txt(P, "*P*", "c"); s.txt(A, "*A*", "d"); s.txt(B, "*B*", "be");
      s.cota(A, P, "12", B); s.txt(entre(A, B), "5", "bd", "dado", -4, -4);
      s.seg(B, P, "pede"); s.cota(B, P, "*d*", A, "pergunta"); s.cota(B, P, "13", A, "sol");
      return "Segmento PA perpendicular ao plano, de medida 12, reta t a 5 de A e a distância d de P até t.";
    });
  },
};
export const semFigura = Object.fromEntries(["LEMA-1901", "LEMA-1902", "LEMA-1903", "LEMA-1904", "LEMA-1909"].map((c) => [c, "o desenho do poliedro deixaria contar a resposta"]));
export { toro, tetra, piramide, trirretangulo };
