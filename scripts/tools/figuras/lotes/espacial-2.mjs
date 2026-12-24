import { quadro, polar, perto } from "../desenho.mjs";
import { cena, faces, arestas, volume, superficie, caixa, poligono, d3, entre, integral, soma, mul, area3 } from "../solido.mjs";
import { toro, tetra, piramide, trirretangulo } from "./espacial-1.mjs";

const O = [0, 0, 0], PI = Math.PI;
const meioDe = (V) => mul(V.reduce(soma), 1 / V.length);
const bloco = (a, b, c, [ta, tb, tc], alt, mais) => () => cena({ az: -62, el: 22, alto: 290, borda: 54 }, (s) => {
  const V = caixa(a, b, c), o = meioDe(V);
  s.poliedro(V); s.cota(V[0], V[1], ta, o); if (tb) s.cota(V[1], V[2], tb, o); if (tc) s.cota(V[0], V[4], tc, o);
  mais?.(s, V, o);
  return alt;
});
const cilindro = (r, h, [tr, th, sobe = 4], alt, mais) => () => cena({ el: 18, alto: 310 }, (s) => {
  s.revol(() => r, 0, h);
  s.seg([0, 0, h], [r, 0, h], "dado", "fino"); s.ponto([0, 0, h]); s.txt([r / 2, 0, h], tr, "c", "dado", 0, sobe);
  s.cota([r, 0, 0], [r, 0, h], th, O);
  mais?.(s);
  return alt;
});
const cone = (r, h, { tr = String(r), desce, th = String(h), g, tg, volumeCerto }, alt) => () => {
  perto(Math.hypot(r, h), g, "geratriz");
  if (volumeCerto) perto(integral((z) => PI * (r - (r * z) / h) ** 2, 0, h), volumeCerto, "volume");
  return cena({ el: 16, alto: 310 }, (s) => {
    s.revol((z) => r - (r * z) / h, 0, h);
    s.seg(O, [r, 0, 0], "dado", "tracejo fino"); s.txt([r / 2, 0, 0], tr, desce ? "b" : "c", "dado", 0, desce ?? 3);
    if (th) { s.seg(O, [0, 0, h], "dado", "tracejo fino"); s.txt([0, 0, h * 0.42], th, "e", "dado", 2); s.reto([r, 0, 0], O, [0, 0, h], "dado", r * 0.12); }
    tg?.(s, [r, 0, 0], [0, 0, h]);
    return alt;
  });
};
const regular = (V, a, vol, F, A, alt, op) => () => {
  const f = faces(V), e = arestas(f), [i, j] = [...e.keys()][0].split(",");
  perto(f.length, F, "faces"); perto(e.size, A, "arestas"); perto(d3(V[i], V[j]), a, "aresta"); perto(volume(V), vol, "volume");
  return cena({ az: -72, el: 16, alto: 300, ...op }, (s) => {
    s.poliedro(V);
    // A medida vai na aresta visível mais baixa da folha
    const [m, n] = [...e].filter(([, fs]) => fs.some((x) => x.n[0] * s.olho[0] + x.n[1] * s.olho[1] + x.n[2] * s.olho[2] > 1e-6)).map(([k]) => k.split(",").map((x) => V[x])).sort((p, q) => op?.direita ? s.P(entre(...q)).reduce((a, b) => a + b) - s.P(entre(...p)).reduce((a, b) => a + b) : s.P(entre(...p))[1] - s.P(entre(...q))[1])[0];
    s.cota(m, n, String(a), meioDe(V), "dado", op?.folga ?? 15);
    return alt;
  });
};
const f = (1 + Math.sqrt(5)) / 2;
const ico = [1, -1].flatMap((i) => [f, -f].flatMap((j) => [[0, i, j], [i, j, 0], [j, 0, i]]));
const dode = [...[1, -1].flatMap((i) => [1, -1].flatMap((j) => [1, -1].map((k) => [i, j, k]))), ...[1 / f, -1 / f].flatMap((i) => [f, -f].flatMap((j) => [[0, i, j], [i, j, 0], [j, 0, i]]))].map((p) => mul(p, f));
const prisma = (base, h) => [...base.map(([x, y]) => [x, y, 0]), ...base.map(([x, y]) => [x, y, h])];
const naEsfera = (R) => (z) => Math.sqrt(Math.max(0, R * R - z * z));

export default {
  "LEMA-2027": () => { const V = [O, [3, 0, 0], [0, 4, 0], [0, 0, 12]]; perto(volume(V), 24, "volume"); perto(d3(V[1], V[2]), 5, "AB"); perto(d3(V[2], V[3]), 4 * Math.sqrt(10), "BC"); perto(d3(V[1], V[3]), 3 * Math.sqrt(17), "AC");
    return cena({ az: 40, el: 24, alto: 380 }, (s) => {
      s.poliedro(V);
      s.txt(entre(O, V[1]), "3", "ce", "dado", 4, 6); s.txt(entre(O, V[2]), "4", "cd", "dado", -6, 6); s.txt(entre(O, V[3], 0.42), "12", "d", "dado", -5);
      s.cota(V[1], V[2], "5", V[3]); s.cota(V[2], V[3], "4√{10}", V[1]); s.cota(V[1], V[3], "3√{17}", V[2]);
      return "Tetraedro com arestas 3, 4 e 12 saindo de um vértice e arestas opostas 5, 4 raiz de 10 e 3 raiz de 17.";
    }); },
  "LEMA-2319": bloco(5, 3, 2, ["5 m", "3 m", "2 m"], "Paralelepípedo retângulo de 5 m por 3 m por 2 m."),
  "LEMA-2320": bloco(8, 5, 3, ["8 cm", "5 cm", "3 cm"], "Caixa fechada de 8 cm por 5 cm por 3 cm."),
  "LEMA-2322": bloco(7, 7, 7, ["7 cm", "", ""], "Cubo de aresta 7 cm dividido em cubinhos de 1 cm.", (s) => { for (let i = 1; i < 7; i++) { s.linha([[i, 0, 0], [i, 0, 7], [i, 7, 7]], "dado", "apoio"); s.linha([[7, i, 0], [7, i, 7], [0, i, 7]], "dado", "apoio"); s.linha([[0, 0, i], [7, 0, i], [7, 7, i]], "dado", "apoio"); } }),
  "LEMA-2323": () => { perto(superficie(caixa(7, 7, 7)), 294, "área"); return bloco(7, 7, 7, ["", "", ""], "Cubo de área total 294 centímetros quadrados e aresta a.", (s, V, o) => { s.seg(V[0], V[1], "pede"); s.cota(V[0], V[1], "*a*", o, "pergunta"); s.cota(V[0], V[1], "7 cm", o, "sol"); })(); },
  "LEMA-2325": () => { const V = prisma(poligono(6, 2), 10); perto(volume(V), 60 * Math.sqrt(3), "volume"); return cena({ az: -80, el: 20, alto: 340 }, (s) => { s.poliedro(V); s.cota(V[4], V[5], "2", [0, 0, 5]); s.cota(V[0], V[6], "10", [0, 0, 5]); return "Prisma reto de altura 10 com base hexagonal regular de lado 2."; }); },
  "LEMA-2326": () => { const V = prisma([[0, 0], [12, 0], [0, 5]], 8); perto(superficie(V) - 60, 240, "área lateral"); return cena({ az: -55, el: 26, alto: 300 }, (s) => { s.poliedro(V); const c = [4, 1.7, 4]; s.cota(V[0], V[1], "12", c); s.cota(V[4], V[5], "13", [0, 0, 8]); s.cota(V[3], V[5], "5", [12, 0, 8]); s.cota(V[1], V[4], "8", c); return "Prisma reto de altura 8 com base triangular de lados 5, 12 e 13."; }); },
  "LEMA-2327": () => { const V = piramide(9, 10); perto(volume(V), 270, "volume"); return cena({ az: -65, el: 20, alto: 310 }, (s) => { s.poliedro(V); s.cota(V[0], V[1], "9", V[4]); s.seg(O, V[4], "dado", "tracejo fino"); s.txt([0, 0, 4], "10", "e", "dado", 3); return "Pirâmide de base quadrada de lado 9 e altura 10."; }); },
  "LEMA-2328": () => { const V = [...piramide(5, 6).slice(0, 4), ...piramide(2, 6).slice(0, 4).map(([x, y]) => [x, y, 6])]; perto(volume(V), 78, "volume"); return cena({ az: -65, el: 20, alto: 310 }, (s) => { s.poliedro(V); s.cota(V[0], V[1], "5", V[6]); s.cota(V[6], V[7], "2", O); s.seg(O, [0, 0, 6], "dado", "tracejo fino"); s.txt([0, 0, 2.6], "6", "e", "dado", 3); return "Tronco de pirâmide de altura 6 com bases quadradas de lados 5 e 2."; }); },
  "LEMA-2329": cilindro(4, 11, ["4 cm", "11 cm", -20], "Lata cilíndrica de raio 4 cm e altura 11 cm."),
  "LEMA-2330": cilindro(3, 14, ["3 cm", "14 cm", -14], "Lata de raio 3 cm e altura 14 cm com a lateral pintada.", (s) => s.regiao([...Array.from({ length: 41 }, (_, i) => [3 * Math.cos(PI + (i * PI) / 40), 3 * Math.sin(PI + (i * PI) / 40), 0]), ...Array.from({ length: 41 }, (_, i) => [3 * Math.cos((-i * PI) / 40), 3 * Math.sin((-i * PI) / 40), 14])])),
  "LEMA-2331": cilindro(5, 7, ["5", "7"], "Cilindro fechado de raio 5 e altura 7."),
  "LEMA-2332": cone(6, 10, { g: Math.sqrt(136), volumeCerto: 120 * PI }, "Cone de raio da base 6 e altura 10."),
  "LEMA-2333": cone(7, 24, { tr: "7 cm", desce: 16, th: "", g: 25, tg: (s, a, b) => s.cota(a, b, "25 cm", O) }, "Chapéu em forma de cone com raio 7 cm e geratriz 25 cm."),
  "LEMA-2334": cone(8, 15, { g: 17, tg: (s, a, b) => { s.seg(a, b, "pede"); s.cota(a, b, "*g*", O, "pergunta"); s.cota(a, b, "17", O, "sol"); } }, "Cone de raio da base 8, altura 15 e geratriz g."),
  "LEMA-2335": cone(9, 12, { g: 15, tg: (s, a, b) => { s.seg(a, b, "sol"); s.cota(a, b, "15", O, "sol"); } }, "Cone de raio 9 e altura 12."),
  "LEMA-2336": () => { const r = (z) => 10 + (5 * z) / 24; perto(integral((z) => PI * r(z) ** 2, 0, 24), 3800 * PI, "volume"); return cena({ el: 18, alto: 320 }, (s) => { s.revol(r, 0, 24); s.seg([0, 0, 24], [15, 0, 24], "dado", "fino"); s.txt([7, 0, 24], "15 cm", "c", "dado", 0, 4); s.seg(O, [10, 0, 0], "dado", "tracejo fino"); s.txt([5.2, 0, 0], "10 cm", "b", "dado", 0, 24); s.seg(O, [0, 0, 24], "dado", "tracejo fino"); s.txt([0, 0, 12], "24 cm", "e", "dado", 2); return "Balde em forma de tronco de cone, com raios 15 cm em cima e 10 cm embaixo e altura 24 cm."; }); },
  "LEMA-2337": () => cena({ el: 18, alto: 280 }, (s) => { s.esfera(O, 6); s.ponto(O); s.seg(O, [6, 0, 0], "dado", "fino"); s.txt([3, 0, 0], "6", "c"); return "Esfera de raio 6."; }),
  "LEMA-2338": () => cena({ el: 18, alto: 280 }, (s) => { s.esfera(O, 11); s.ponto(O); s.seg(O, [11, 0, 0], "dado", "fino"); s.txt([5.5, 0, 0], "11 cm", "c"); return "Bola esférica de raio 11 cm."; }),
  "LEMA-2339": () => { const r = naEsfera(5); perto(integral((z) => PI * (25 - z * z), 2, 5), 36 * PI, "calota"); return cena({ el: 16, alto: 310 }, (s) => {
    s.circulo(O, 5, s.dir, s.cima, "dado", "apoio"); s.revol(r, 2, 5);
    s.ponto(O); s.seg(O, [-5 * Math.cos(PI / 7), 0, -5 * Math.sin(PI / 7)], "dado", "fino"); s.txt([-2.2, 0, -1], "5", "b", "dado", 6, 2);
    s.seg([0, 0, 2], [0, 0, 5], "dado", "tracejo fino"); s.txt([0, 0, 4.25], "3", "d"); s.ponto([0, 0, 2]);
    return "Esfera de raio 5 cortada por um plano, com a calota de altura 3 em destaque."; }); },
  "LEMA-2340": toro(10, 3, "Toro gerado por um círculo de raio 3 com centro a 10 do eixo.", 20),
  "LEMA-2342": regular(tetra(6), 6, 18 * Math.sqrt(2), 4, 6, "Tetraedro regular de aresta 6."),
  "LEMA-2344": () => { const V = tetra(9); perto(V[3][2], 3 * Math.sqrt(6), "altura"); perto(d3(V[0], V[3]), 9, "aresta"); return cena({ az: -72, el: 16, alto: 310 }, (s) => { s.poliedro(V); s.cota(V[0], V[1], "9", V[3]); s.seg(O, V[3], "pede"); s.ponto(O, "pede"); s.reto(V[1], O, V[3], "pede", 0.7); s.txt([0, 0, 3.4], "*h*", "e", "pergunta", 3); s.txt([0, 0, 3.4], "3√6", "e", "sol", 5); return "Tetraedro regular de aresta 9 com a altura h marcada."; }); },
  "LEMA-2345": regular([1, -1].flatMap((i) => [[i, 0, 0], [0, i, 0], [0, 0, i]]).map((p) => mul(p, 3 / Math.sqrt(2))), 3, 9 * Math.sqrt(2), 8, 12, "Octaedro regular de aresta 3.", { az: -22, direita: true }),
  "LEMA-2346": regular(dode, 2, 30 + 14 * Math.sqrt(5), 12, 30, "Dodecaedro regular de aresta 2.", { az: -78, el: 12 }),
  "LEMA-2347": regular(ico, 2, (10 * (3 + Math.sqrt(5))) / 3, 20, 30, "Icosaedro regular de aresta 2.", { az: -78, el: 12 }),
  "LEMA-2348": () => { const V = prisma(poligono(3, 4 / Math.sqrt(3), 0, 210), 9); perto(volume(V), 36 * Math.sqrt(3), "volume"); return cena({ az: -72, el: 20, alto: 330 }, (s) => { s.poliedro(V); s.cota(V[0], V[1], "4", [0, 0, 5]); s.cota(V[1], V[4], "9", [0, 0, 5]); return "Prisma triangular regular com aresta da base 4 e altura 9."; }); },
  "LEMA-2356": () => { const q = quadro([-35, 35 + 70 * PI, -6, 70], { borda: 24, alto: 200 }), c = [0, 35], d = [70 * PI, 35]; perto(2 * PI * 35, 70 * PI, "volta");
    q.seg([-35, 0], [35 + 70 * PI, 0], "dado", "apoio"); q.circ(c, 35); q.ponto(c); q.seg(c, polar(c, 35, 90), "dado", "fino"); q.txt([0, 52], "35 cm", "d", "dado", 22, -14); q.circ(d, 35, "dado", "apoio tracejo"); q.seg([0, 0], [70 * PI, 0], "pede", "grosso"); q.ponto([0, 0]); q.txt([35 * PI, 0], "*d*", "b", "pergunta"); q.txt([35 * PI, 0], "70*π* cm", "b", "sol");
    return q.pronta("Roda de raio 35 cm que rola uma volta completa no chão e anda a distância d."); },
  "LEMA-2358": () => { const q = quadro([-12, 12, -1, 12], { alto: 300 }); perto((12 * 150 * PI) / 180, 10 * PI, "arco"); const A = [12, 0], B = polar([0, 0], 12, 150); q.seg([0, 0], A); q.seg([0, 0], B); q.ponto([0, 0]); q.arco([0, 0], 12, 150, 180, "dado", "apoio"); q.arco([0, 0], 12, 0, 150, "pede", "grosso"); q.ang(A, [0, 0], B, "5*π*/6"); q.txt([6, 0], "12", "b"); q.txt(polar([0, 0], 12, 60), "*s*", "cd", "pergunta"); q.txt(polar([0, 0], 12, 60), "10*π*", "cd", "sol", -4); return q.pronta("Arco s de uma circunferência de raio 12 com ângulo central de 5 pi sobre 6."); },
  "LEMA-2359": () => { const q = quadro([-13, 13, -13, 13], { alto: 300 }); perto(PI * (169 - 100), 69 * PI, "coroa"); const v = (r, s) => Array.from({ length: 91 }, (_, i) => polar([0, 0], r, s * 4 * i)); q.regiao([...v(13, 1), ...v(10, -1)]); q.circ([0, 0], 13); q.circ([0, 0], 10); q.ponto([0, 0]); q.seg([0, 0], polar([0, 0], 13, 35), "dado", "fino"); q.seg([0, 0], [-10, 0], "dado", "fino"); q.txt(polar([0, 0], 6, 35), "13 m", "ce", "dado", 6, -2); q.txt([-5, 0], "10 m", "b"); return q.pronta("Pista entre duas circunferências de mesmo centro, com raios 13 m e 10 m."); },
  "LEMA-2381": () => { perto(PI * 20 * (25 - 16), 180 * PI, "volume"); return cena({ el: 38, alto: 380 }, (s) => { s.revol(() => 5, 0, 20); s.regiao([...Array.from({ length: 73 }, (_, i) => [5 * Math.cos((i * PI) / 36), 5 * Math.sin((i * PI) / 36), 20]), ...Array.from({ length: 73 }, (_, i) => [4 * Math.cos((i * PI) / 36), -4 * Math.sin((i * PI) / 36), 20])]); s.circulo([0, 0, 20], 4); s.revol(() => 4, 0, 20, "dado", "tracejo fino", false); s.anel(0, 4, "dado", "tracejo fino", 1); s.cota([5, 0, 0], [5, 0, 20], "20 cm", O); s.seg([0, 0, 20], [-4, 0, 20], "dado", "fino"); s.txt([-2, 0, 20], "4 cm", "b", "dado", 0, -3); s.seg([0, 0, 20], [5 * Math.cos(0.9), 5 * Math.sin(0.9), 20], "dado", "fino"); s.txt([5 * Math.cos(0.9), 5 * Math.sin(0.9), 20], "5 cm", "cd"); return "Tubo de altura 20 cm, raio externo 5 cm e raio interno 4 cm."; }); },
  "LEMA-2382": () => { perto(2 * PI * 7 * 4, 56 * PI, "zona"); return cena({ el: 16, alto: 310 }, (s) => { s.circulo(O, 7, s.dir, s.cima, "dado", "apoio"); s.revol(naEsfera(7), 0.5, 4.5); s.ponto(O); s.seg(O, [7 * Math.cos(-0.8), 0, 7 * Math.sin(-0.8)], "dado", "fino"); s.txt([2.5, 0, -2.6], "7", "cd"); s.seg([0, 0, 0.5], [0, 0, 4.5], "dado", "tracejo fino"); s.txt([0, 0, 1.55], "4", "d"); return "Esfera de raio 7 cortada por dois planos paralelos distantes 4, com a zona entre eles em destaque."; }); },
  "LEMA-2383": () => { perto(integral((z) => PI * (25 - z * z), 3, 5), (52 * PI) / 3, "volume"); perto(naEsfera(5)(3), 4, "raio da base"); return cena({ el: 18, alto: 260 }, (s) => { s.revol(naEsfera(5), 3, 5); s.seg([0, 0, 3], [4, 0, 3], "dado", "tracejo fino"); s.txt([2, 0, 3], "4", "b", "dado", 0, -2); s.seg([0, 0, 3], [0, 0, 5], "dado", "tracejo fino"); s.txt([0, 0, 4], "2", "e"); s.ponto([0, 0, 3]); return "Segmento esférico de uma base, com altura 2 e raio da base 4."; }); },
  "LEMA-2384": () => { perto(integral((x) => PI * 6 * (1 - (x * x) / 25), -5, 5), 40 * PI, "volume"); return cena({ az: -72, el: 20, alto: 280 }, (s) => { const e = [5, 3, 2], pt = (w) => { const m = Math.hypot(...w.map((x, i) => x * e[i])); return w.map((x, i) => (x * e[i] ** 2) / m); }; s.linha(Array.from({ length: 91 }, (_, i) => pt(soma(mul(s.dir, Math.cos((i * PI) / 45)), mul(s.cima, Math.sin((i * PI) / 45)))))); const eq = (i) => [5 * Math.cos(i), 3 * Math.sin(i), 0], vo = (a, b) => Array.from({ length: 41 }, (_, i) => eq(a + ((b - a) * i) / 40)); s.linha(vo(Math.atan2(s.olho[1] / 3, s.olho[0] / 5) - PI / 2, Math.atan2(s.olho[1] / 3, s.olho[0] / 5) + PI / 2), "dado", "fino"); s.linha(vo(Math.atan2(s.olho[1] / 3, s.olho[0] / 5) + PI / 2, Math.atan2(s.olho[1] / 3, s.olho[0] / 5) + 1.5 * PI), "dado", "tracejo fino"); s.ponto(O); for (const p of [[5, 0, 0], [0, -3, 0], [0, 0, 2]]) s.seg(O, p, "dado", "fino"); s.txt([2.8, 0, 0], "5", "c"); s.txt([0, -1.5, 0], "3", "e"); s.txt([0, 0, 0.62], "2", "d", "dado", -4); return "Elipsoide de semieixos 2, 3 e 5."; }); },
  "LEMA-2385": () => { const q = quadro([-7, 7, -4, 4], { borda: 30, alto: 300 }); perto(integral((t) => 2 * 4 * Math.cos(t) * 7 * Math.cos(t), -PI / 2, PI / 2), 28 * PI, "área"); const e = Array.from({ length: 91 }, (_, i) => [7 * Math.cos((i * PI) / 45), 4 * Math.sin((i * PI) / 45)]); q.regiao(e); q.poli(e); q.seg([-7, 0], [7, 0], "dado", "fino"); q.seg([0, -4], [0, 4], "dado", "fino"); q.txt([-3.5, 0], "14 m", "b"); q.txt([0, 2], "8 m", "d"); return q.pronta("Jardim elíptico com eixo maior de 14 m e eixo menor de 8 m."); },
  "LEMA-2386": () => { const r = (z) => 5 * Math.sqrt(Math.max(z, 0) / 8); perto(integral((z) => PI * r(z) ** 2, 0, 8), 100 * PI, "volume"); return cena({ el: 18, alto: 300 }, (s) => { s.revol(r, 0, 8); s.seg(O, [0, 0, 8], "dado", "tracejo fino"); s.txt([0, 0, 4], "8", "e"); s.seg([0, 0, 8], [5, 0, 8], "dado", "fino"); s.txt([2.5, 0, 8], "5", "c", "dado", 0, 4); return "Paraboloide de revolução cortado a uma altura 8 do vértice, com raio 5 no corte."; }); },
  "LEMA-2387": () => { const r = (z) => Math.sqrt(9 + z * z); perto(integral((z) => PI * r(z) ** 2, -3, 3), 72 * PI, "volume"); return cena({ el: 23, alto: 340, borda: 64 }, (s) => { s.revol(r, -3, 3); s.anel(0, 3, "dado", "fino"); s.seg([0, 0, -3], [0, 0, 3], "dado", "tracejo fino"); s.seg(O, [3, 0, 0], "dado", "fino"); s.txt([1.5, 0, 0], "3", "c", "dado", 0, 2); s.ponto(O); s.txt([r(3), 0, 3], "*z* = 3", "d"); s.txt([r(3), 0, -3], "*z* = −3", "d"); return "Hiperboloide de uma folha entre as cotas menos 3 e 3, com raio 3 no meio."; }); },
};
