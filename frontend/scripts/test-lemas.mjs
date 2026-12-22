import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const fonte = await readFile(new URL("../lib/lemas.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
const { lemaConferido, lemasComNome, porTopico, procurarLemas } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

const linha = (codigo, titulo, extra = {}) => ({
  codigo,
  titulo,
  materia: "Geometria Plana",
  topico: "Triângulos",
  formula_latex: "a^2=b^2+c^2",
  gatilho_reconhecimento: `quando ${codigo}`,
  intuicao_prova: `porque ${codigo}`,
  ...extra,
});

test("entrada numerada ou sem fórmula fica fora do catálogo", () => {
  const lemas = lemasComNome([
    linha("L1", "Teorema de Pitágoras"),
    linha("L2", "Lema Tático de Triângulos: Configuração Canônica #148"),
    linha("L3", "Sem conteúdo", { formula_latex: null }),
  ]);
  assert.deepEqual(lemas.map((l) => l.codigo), ["L1"]);
});

test("frase repetida em vários lemas é genérica e não aparece", () => {
  const generica = "Problema com a estrutura indicada";
  const lemas = lemasComNome([
    ...["A", "B", "C", "D"].map((c) => linha(c, `Lema ${c}`, { gatilho_reconhecimento: generica })),
    linha("E", "Lema E"),
  ]);
  assert.equal(lemas[0].quando, "");
  assert.equal(lemas[0].porque, "porque A");
  assert.equal(lemas[4].quando, "quando E");
});

test("o título perde a etiqueta da matéria", () => {
  assert.equal(lemasComNome([linha("L1", "Combinatória: arranjos simples")])[0].titulo, "Arranjos simples");
});

test("a busca ignora acento, exige todas as palavras e põe o título na frente", () => {
  const lemas = lemasComNome([
    linha("L1", "Área do trapézio", { gatilho_reconhecimento: "vale também para a fórmula de Heron" }),
    linha("L2", "Fórmula de Heron"),
  ]);
  assert.deepEqual(procurarLemas(lemas, "formula de heron").map((l) => l.codigo), ["L2", "L1"]);
  assert.deepEqual(procurarLemas(lemas, "trapezio area").map((l) => l.codigo), ["L1"]);
  assert.equal(procurarLemas(lemas, "girard").length, 0);
});

test("os tópicos saem em ordem alfabética", () => {
  const lemas = lemasComNome([linha("L1", "Um", { topico: "Triângulos" }), linha("L2", "Dois", { topico: "Áreas" })]);
  assert.deepEqual(porTopico(lemas).map(([t]) => t), ["Áreas", "Triângulos"]);
});

test("o lema só aparece na questão depois de conferido", () => {
  assert.equal(lemaConferido({ lema_codigo: "LEMA-0001", lema_provenance: "unassigned" }), false);
  assert.equal(lemaConferido({ lema_codigo: "LEMA-0001" }), false);
  assert.equal(lemaConferido({ lema_codigo: null, lema_provenance: "human_verified" }), false);
  assert.equal(lemaConferido({ lema_codigo: "LEMA-0001", lema_provenance: "human_verified" }), true);
});
