import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import katex from "katex";

const compilar = (fonte) => {
  const { outputText } = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
  return `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
};
const ler = (nome) => readFile(new URL(`../lib/${nome}.ts`, import.meta.url), "utf8");

const p = await import(compilar(await ler("painel")));
const { resumirEnunciado } = await import(compilar((await ler("resumo-enunciado"))
  .replace('"./math-parser"', JSON.stringify(compilar(await ler("math-parser"))))
  .replace('"./tabela-markdown"', JSON.stringify(compilar(await ler("tabela-markdown"))))
  .replace('"./math-preview"', JSON.stringify(compilar(await ler("math-preview"))))));

const questao = (id, materia = "Álgebra", extra = {}) => ({ id, banca: "EEAR", ano: 2017, materia, topico: materia, resumo: `Questão ${id}`, figura: null, ...extra });
const tentativa = (questao_id, data_hora, acertou = 1, extra = {}) => ({ questao_id, data_hora, acertou, tempo_segundos: 60, tipo_erro: acertou ? "nenhum" : "outro", materia: "Álgebra", topico: "", ...extra });
const montar = (dados) => p.montarPainel({ tentativas: [], revisoes: [], questoes: [], total: 0, certas: 0, tempoMedio: null, agora: new Date("2026-12-21T15:00:00Z"), ...dados });
const ponto = (id, volta, area = "Álgebra", extra = {}) => ({ id, area, volta, certa: true, fonte: "", resumo: "", figura: null, segundos: 60, respondidaHa: 1, vezes: 1, ...extra });

test("agrupa as matérias do banco nas seis áreas", () => {
  const casos = {
    "Funções": "Álgebra", "Polinômios e Complexos": "Álgebra", "Geometria Analítica": "Geometria", "Geometria Espacial": "Geometria",
    "Trigonometria": "Trigonometria", "Cálculo 3": "Cálculo", "Álgebra Linear I": "Cálculo", "Probabilidade e Combinatória": "Combinatória",
    "Matemática Básica": "Aritmética", "Teoria dos Números": "Aritmética",
  };
  for (const [materia, area] of Object.entries(casos)) assert.equal(p.areaDaMateria(materia, materia), area, materia);
  assert.equal(p.areaDaMateria(null, null), "Aritmética");
});

test("o dia vira à meia-noite de Brasília, não às 21h", () => {
  assert.equal(p.diaBrasilia(new Date("2026-12-22T01:00:00Z")), "2026-12-21");
  const noite = montar({ agora: new Date("2026-12-22T01:00:00Z"), questoes: [questao(1)], revisoes: [{ item_id: 1, repeticoes: 1, proxima_revisao: "2026-12-22" }] });
  assert.equal(noite.pontos[0].volta, 1);
});

test("ponto junta a revisão com a última resposta", () => {
  const d = montar({
    questoes: [questao(1), questao(2, "Geometria Plana")],
    revisoes: [
      { item_id: 1, repeticoes: 0, proxima_revisao: "2026-12-19" },
      { item_id: 2, repeticoes: 2, proxima_revisao: "2026-12-24" },
      { item_id: 99, repeticoes: 1, proxima_revisao: "2026-12-24" },
    ],
    tentativas: [tentativa(1, "2026-12-18T12:00:00Z", 0, { tempo_segundos: 200 }), tentativa(1, "2026-12-10T12:00:00Z", 1)],
  });
  assert.equal(d.pontos.length, 2, "revisão de questão que saiu do banco não vira ponto");
  assert.deepEqual([d.pontos[0].volta, d.pontos[0].certa, d.pontos[0].vezes, d.pontos[0].respondidaHa], [-2, false, 2, 3]);
  assert.deepEqual([d.pontos[1].volta, d.pontos[1].certa, d.pontos[1].vezes], [3, true, 0], "sem tentativa, vale o que o SM-2 guardou");
  assert.equal(d.pontos[0].fonte, "EEAR 2017, Álgebra");
  assert.deepEqual(d.erros, { conta: 1, leitura: 0, conceito: 0 });
  assert.deepEqual(d.areas[0], { area: "Álgebra", respostas: 2, certas: 1 });
});

test("área mais fraca só aparece com respostas suficientes para comparar", () => {
  const areas = (...linhas) => linhas.map(([area, certas, respostas]) => ({ area, certas, respostas }));
  assert.deepEqual(p.areaMaisFraca(areas(["Álgebra", 8, 10], ["Geometria", 4, 10], ["Cálculo", 0, 1])), { area: "Geometria", taxa: 40 }, "uma resposta errada em Cálculo é acaso");
  assert.equal(p.areaMaisFraca(areas(["Álgebra", 1, 10])), null, "sem outra área, não há comparação");
  assert.equal(p.areaMaisFraca(areas(["Álgebra", 3, 3], ["Geometria", 5, 5])), null, "tudo certo");
  assert.equal(p.areaMaisFraca(areas(["Álgebra", 2, 4], ["Geometria", 3, 6])), null, "empate não tem pior");
  assert.equal(p.areaMaisFraca(p.PAINEL_VAZIO.areas), null);
});

test("tipo de erro gravado vale mais que o tempo", () => {
  assert.equal(p.tipoDoErro("conceitual", 10), "conceito");
  assert.equal(p.tipoDoErro("conta_sinal", 10), "conta");
  assert.equal(p.tipoDoErro("simulado_incorreto", 10), "leitura");
  assert.equal(p.tipoDoErro(null, 181), "conta");
  assert.equal(p.tipoDoErro("outro", 100), "conceito");
});

test("dias seguidos aguentam até o fim do dia seguinte", () => {
  assert.equal(p.diasSeguidos(new Set(["2026-12-21", "2026-12-20", "2026-12-18"]), "2026-12-21"), 2);
  assert.equal(p.diasSeguidos(new Set(["2026-12-20", "2026-12-19"]), "2026-12-21"), 2);
  assert.equal(p.diasSeguidos(new Set(["2026-12-19"]), "2026-12-21"), 0);
  assert.equal(p.diasSeguidos(new Set(["2027-01-01", "2026-12-31"]), "2027-01-01"), 2);
});

test("a rota pega as mais atrasadas, até o teto, e segue área por área", () => {
  const muitos = Array.from({ length: 30 }, (_, i) => ponto(i, -i, i % 2 ? "Álgebra" : "Geometria"));
  const rota = p.rotaDeHoje([...muitos, ponto(100, 1)]);
  assert.equal(rota.length, p.MAX_REVISAO);
  assert.ok(rota.every((x) => x.volta <= -10));
  assert.deepEqual([...new Set(rota.map((x) => x.area))], ["Álgebra", "Geometria"]);
  assert.deepEqual(p.rotaDeHoje([ponto(1, 1)]), []);
});

test("minutos previstos têm teto por questão e nunca dão zero", () => {
  assert.equal(p.minutosPrevistos([ponto(1, 0, "Álgebra", { segundos: 50_000 })], null), 15);
  assert.equal(p.minutosPrevistos([ponto(1, 0, "Álgebra", { segundos: 5 })], null), 1);
  assert.equal(p.minutosPrevistos([ponto(1, 0, "Álgebra", { segundos: null })], 120), 2);
});

test("novas começam pela área mais fraca e não repetem o que já foi feito", () => {
  const d = montar({ questoes: [questao(1)], revisoes: [{ item_id: 1, repeticoes: 0, proxima_revisao: "2026-12-22" }],
    tentativas: [tentativa(1, "2026-12-21T12:00:00Z", 0), tentativa(5, "2026-12-20T12:00:00Z", 1, { materia: "Geometria" })] });
  const novas = p.escolherNovas([questao(1), questao(2, "Geometria"), questao(3, "Trigonometria"), questao(4)], d);
  assert.deepEqual(novas.map((q) => q.id), [4, 2, 3]);
  assert.deepEqual(p.escolherNovas([], d), []);
});

for (const largura of [335, 700, 900]) {
  test(`mapa de ${largura}px não sobrepõe pontos nem passa da borda`, () => {
    const pontos = Array.from({ length: 160 }, (_, i) => ponto(i, i < 90 ? -1 : (i * 7) % 40, p.AREAS[i % 6]));
    const mapa = p.desenharMapa(pontos, largura);
    const desenhados = [...mapa.pontos, ...mapa.sobras];
    assert.equal(mapa.pontos.length + mapa.sobras.reduce((s, x) => s + x.pontos.length, 0), 160, "nenhuma questão some da conta");
    for (const a of desenhados) {
      assert.ok(a.x >= 18 && a.x + 18 <= largura + 4, `x=${a.x}`);
      assert.ok(a.y + 18 <= mapa.altura + 4, `y=${a.y}`);
    }
    for (let i = 0; i < desenhados.length; i++) for (let j = i + 1; j < desenhados.length; j++) {
      const d = Math.hypot(desenhados[i].x - desenhados[j].x, desenhados[i].y - desenhados[j].y);
      assert.ok(d >= 20, `pontos a ${d.toFixed(1)}px`);
    }
  });
}

test("textos de tempo", () => {
  assert.deepEqual([80, 60, 5, 0].map(p.tempoPorExtenso), ["1 min 20 s", "1 min", "5 s", "0 s"]);
  assert.deepEqual([-2, -1, 0, 1, 3].map(p.quandoVolta), ["Esperando há 2 dias", "Esperando há 1 dia", "Volta hoje", "Volta amanhã", "Volta em 3 dias"]);
});

test("resumo tira alternativas e imagens e mantém as fórmulas inteiras", () => {
  const r = resumirEnunciado("Seja $$ x = \\frac{1}{2} + \\frac{1}{2} $$ Indique qual item abaixo corresponde a x.\n\n(A) $x=2$\n(B) $x=1$");
  assert.ok(r.includes("\\frac{1}{2}") && !r.includes("(A)") && !r.includes("x=2"));
  assert.ok(!resumirEnunciado("Veja a figura.\n\n![](https://exemplo.com/a.png)\n\nQuanto mede?").includes("!["));
  const longo = resumirEnunciado(`Texto ${"muito ".repeat(60)} $a^2 + b^2$`, 100);
  assert.ok(longo.endsWith("…") && longo.length < 120);
  const matriz = resumirEnunciado(String.raw`Todos os pontos $P(a, b)$ têm a forma $P = \begin{pmatrix} a \\ b \end{pmatrix}$.\n\nAo aplicarmos $A$, e com $\nu \neq 0$, temos`);
  assert.ok(matriz.includes("\\nu \\neq 0") && !/\\n\\n/.test(matriz), matriz);
  for (const [, tex] of matriz.matchAll(/\$([^$]+)\$/g)) katex.renderToString(tex, { throwOnError: true });
  assert.equal(resumirEnunciado(null), "");
});
