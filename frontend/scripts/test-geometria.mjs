import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { createRequire } from "node:module";

const ts = createRequire(import.meta.url)("typescript");
const urls = {};
for (const nome of ["geometria", "geometria-calculo", "geometria-toque"]) {
  const fonte = fs.readFileSync(new URL(`../lib/${nome}.ts`, import.meta.url), "utf8");
  let { outputText } = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } });
  for (const [de, url] of Object.entries(urls)) outputText = outputText.replaceAll(`"./${de}"`, `"${url}"`);
  urls[nome] = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
}
const G = await import(urls.geometria);
const C = await import(urls["geometria-calculo"]);
const T = await import(urls["geometria-toque"]);

const mesa = { px: 0.025, alcance: 9, ima: 1 };
const perto = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} deveria ser ${b}`);
/** Toca nos lugares, um por um, e devolve a construção pronta. */
function usa(construcao, ferramenta, lugares, valor, m = mesa) {
  let a = { construcao, escolhidos: [] };
  for (const [x, y] of lugares) a = T.toca(a, ferramenta, { x, y }, m, valor);
  assert.ok(a.pronto, a.erro ?? "não terminou");
  return a.construcao;
}
const forma = (c, tipo, i = 0) => C.calcula(c).get(c.filter((p) => p.tipo === tipo)[i].id);
const deNome = (c, nome) => C.calcula(c).get(c.find((p) => p.nome === nome).id);

test("triângulo 3, 4, 5: ângulos, área e altura", () => {
  let c = usa([], "poligono", [[0, 0], [4, 0], [0, 3], [0, 0]]);
  c = usa(c, "area", [[0.8, 0.8]]);
  perto(forma(c, "area").valor, 6);
  c = usa(c, "angulo", [[4, 0], [0, 0], [0, 3]]);
  c = usa(c, "angulo", [[0, 0], [4, 0], [0, 3]]);
  perto(forma(c, "angulo").valor, 90);
  perto(forma(c, "angulo", 1).valor, 36.86989764584402);
  c = usa(c, "perpendicular", [[2, 1.5], [0, 0]]);
  const h = T.pontoAqui(c, { x: 1.44, y: 1.92 }, mesa);
  assert.equal(h.construcao.at(-1).tipo, "encontro");
  const f = C.calcula(h.construcao).get(h.id);
  perto(Math.hypot(f.x, f.y), 2.4);
});

test("as construções prontas dão o que o nome promete", () => {
  const [altura, mediatriz, inscrito, circunscrito, arco, tangentes] = G.PRONTAS.map((p) => p.construcao());
  perto(forma(altura, "distancia").valor, 4.8);
  perto(deNome(mediatriz, "M").x, 0);
  const k = forma(inscrito, "circulo");
  for (let i = 0; i < 3; i++) perto(C.longeDe(forma(inscrito, "segmento", i), k.c), k.r);
  const o = forma(circunscrito, "circulo");
  for (const v of ["A", "B", "C"]) perto(C.dist(o.c, deNome(circunscrito, v)), o.r);
  perto(forma(arco, "angulo", 0).valor, 120);
  perto(forma(arco, "angulo", 1).valor, 60);
  perto(forma(tangentes, "distancia", 0).valor, Math.sqrt(40));
  perto(forma(tangentes, "distancia", 1).valor, Math.sqrt(40));
  for (const { nome, construcao } of G.PRONTAS) assert.ok([...C.calcula(construcao()).values()].every(Boolean), nome);
});

test("o toque usa o ponto que existe, prende no cruzamento e na linha", () => {
  let c = usa([], "segmento", [[0, 0], [4, 4]]);
  c = usa(c, "segmento", [[0, 4], [4, 0]]);
  assert.equal(T.pontoAqui(c, { x: 0.1, y: 0.1 }, mesa).construcao, c);
  assert.equal(T.pontoAqui(c, { x: 2.1, y: 2 }, mesa).construcao.at(-1).tipo, "encontro");
  const preso = T.pontoAqui(c, { x: 3.05, y: 3 }, mesa).construcao.at(-1);
  assert.equal(preso.tipo, "pontoEm");
  perto(preso.t, 0.75);
  const solto = T.pontoAqui(c, { x: 7.2, y: 0.9 }, mesa).construcao.at(-1);
  assert.deepEqual([solto.tipo, solto.x, solto.y], ["ponto", 7, 1]);
  const semIma = T.pontoAqui(c, { x: 7.2, y: 0.9 }, { ...mesa, ima: null }).construcao.at(-1);
  assert.equal(semIma.x, 7.2);
});

test("arrastar o vértice leva junto tudo que depende dele", () => {
  let c = usa([], "segmento", [[0, 0], [4, 0]]);
  c = usa(c, "medio", [[0, 0], [4, 0]]);
  const b = c.find((p) => p.nome === "B");
  c = T.arrasta(c, b.id, { x: 4, y: 0 }, { x: 10, y: 2 }, mesa);
  assert.deepEqual(deNome(c, "C"), { t: "ponto", x: 5, y: 1 });
  const s = c.find((p) => p.tipo === "segmento");
  c = T.arrasta(c, s.id, { x: 5, y: 1 }, { x: 6, y: 1 }, mesa);
  assert.deepEqual([deNome(c, "A").x, deNome(c, "B").x], [1, 11]);
  // Ponto médio não se arrasta
  assert.equal(T.arrasta(c, c.find((p) => p.nome === "C").id, { x: 6, y: 1 }, { x: 0, y: 0 }, mesa), c);
});

test("compasso, raio dado, ângulo dado e tangente no próprio círculo", () => {
  let c = usa([], "segmento", [[0, 0], [3, 0]]);
  c = usa(c, "compasso", [[0, 0], [3, 0], [6, 2]]);
  perto(forma(c, "compasso").r, 3);
  c = usa([], "circuloRaio", [[0, 0]], 5);
  c = usa(c, "tangente", [[5, 0], [0, 5]]);
  assert.equal(c.at(-1).tipo, "tangenteEm");
  perto(forma(c, "tangenteEm").d.x, 0);
  const g = usa([], "anguloDado", [[4, 0], [0, 0]], 37);
  const giro = [4 * Math.cos((37 * Math.PI) / 180), 4 * Math.sin((37 * Math.PI) / 180)];
  perto(forma(usa(g, "angulo", [[4, 0], [0, 0], giro]), "angulo").valor, 37);
  assert.match(T.toca({ construcao: [], escolhidos: [] }, "circuloRaio", { x: 0, y: 0 }, mesa, 0).erro, /raio maior que zero/);
});

test("o que deixa de existir some e volta, sem quebrar o resto", () => {
  let c = usa([], "circuloRaio", [[0, 0]], 2);
  c = usa(c, "circuloRaio", [[3, 0]], 2);
  c = T.pontoAqui(c, { x: 1.5, y: 1.32 }, mesa).construcao;
  const e = c.at(-1);
  assert.equal(e.tipo, "encontro");
  const longe = G.muda(c, c.find((p) => p.nome === "B").id, { x: 9 });
  assert.equal(C.calcula(longe).get(e.id), null);
  assert.match(G.descreve(longe, e, C.medidas(C.calcula(longe))), /não se cortam agora/);
  assert.ok(C.calcula(G.muda(longe, c.find((p) => p.nome === "B").id, { x: 3 })).get(e.id).y > 0);
});

test("apagar leva junto só o que depende; repetir não duplica", () => {
  let c = usa([], "poligono", [[0, 0], [4, 0], [0, 3], [0, 0]]);
  assert.equal(usa(c, "segmento", [[4, 0], [0, 0]]).length, c.length);
  c = G.remove(c, c.find((p) => p.nome === "C").id);
  assert.deepEqual(c.map((p) => p.tipo), ["ponto", "ponto", "segmento"]);
});

test("as frases dizem o que foi construído, sem buracos nem travessão", () => {
  const vistos = new Set();
  const exemplos = [
    ...G.PRONTAS.map((p) => p.construcao()),
    usa([], "anguloDado", [[4, 0], [0, 0]], 37),
    usa(usa([], "reta", [[0, 0], [4, 0]]), "paralela", [[2, 0], [1, 3]]),
    usa([], "circulo3", [[0, 0], [4, 0], [0, 3]]),
    usa([], "compasso", [[0, 0], [3, 0], [6, 2]]),
    usa(usa([], "poligono", [[0, 0], [4, 0], [0, 3], [0, 0]]), "area", [[1, 1]]),
    usa([], "medio", [[0, 0], [4, 0]]),
    usa(usa([], "circulo", [[0, 0], [3, 0]]), "tangente", [[3, 0], [-3, 0]]),
  ];
  for (const c of exemplos)
    c.forEach((p) => {
      vistos.add(p.tipo);
      const frase = G.descreve(c, p, C.medidas(C.calcula(c)));
      assert.doesNotMatch(frase, /undefined|NaN|\?|—|–/, frase);
    });
  assert.equal(vistos.size, 22, [...vistos].join(" "));
  const c = G.PRONTAS[0].construcao();
  assert.match(G.descreveTudo(c, C.medidas(C.calcula(c))).at(-1), /^Distância de A a H: 4,8\. É o que a questão pede\.$/);
});

test("nome, número e grade", () => {
  const c = usa([], "segmento", [[0, 0], [4, 0]]);
  assert.match(G.nomeRuim(c, c[0].id, "B"), /Já existe B/);
  assert.equal(G.nomeRuim(c, c[0].id, "A1"), null);
  assert.ok(G.nomeRuim(c, c[0].id, "<b>"));
  assert.equal(G.leNumero("4,8"), 4.8);
  assert.equal(G.leNumero("abc"), null);
  assert.equal(G.numero(-0.0001), "0");
  assert.equal(C.passoDaGrade(1 / 40), 1);
  assert.equal(C.passoDaGrade(1 / 400), 0.1);
});
