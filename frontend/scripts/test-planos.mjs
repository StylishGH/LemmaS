import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const { outputText } = ts.transpileModule(await readFile(new URL("../lib/planos.ts", import.meta.url), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
const p = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

let id = 0;
const q = (banca, materia, topico, subtopico, extra = {}) => ({ id: ++id, banca, materia, topico, subtopico, ano: 2020, categoria_banca: "Concurso Militar", ...extra });
const planoDe = (banca, lote) => p.planosDasProvas(lote).find((x) => x.banca === banca);
const ondeNoEdital = (questao) => {
  const plano = planoDe(questao.banca, [questao]);
  return plano.blocos.flatMap((b) => b.assuntos.map((a) => [b.nome, a])).find(([, a]) => a.ids.length)?.flatMap((x) => (typeof x === "string" ? x : x.nome)).join(": ") ?? "sobra";
};

test("cada etiqueta da EEAR cai no item certo do edital", () => {
  const casos = [
    ["Geometria Plana", "Geometria Plana", "Lei dos Senos", "Trigonometria: Leis dos senos e dos cossenos"],
    ["Geometria Espacial", "Geometria Espacial", "Cubo e Esfera", "Geometria espacial: Cilindro, cone e esfera"],
    ["Geometria Analítica", "Geometria Analítica", "Ponto Médio", "Geometria analítica: Ponto, distância e baricentro"],
    ["Geometria Plana", "Geometria Plana", "Potência de Ponto", "Geometria plana: Circunferência e círculo"],
    ["Álgebra", "Álgebra", "Progressão Geométrica", "Álgebra: Progressões"],
    ["Álgebra", "Álgebra", "Sistemas Lineares", "Álgebra: Sistemas lineares"],
    ["Álgebra", "Álgebra", "Polinômios", "Álgebra: Polinômios"],
    ["Polinômios e Complexos", "Polinômios e Complexos", "Potências de i", "Álgebra: Números complexos"],
    ["Probabilidade e Combinatória", "Estatística", "Média Aritmética", "Contagem e estatística: Média, moda e mediana"],
    // O edital atual pede só medidas de tendência central
    ["Probabilidade e Combinatória", "Estatística", "Medidas de dispersão", "sobra"],
  ];
  for (const [m, t, st, esperado] of casos) assert.equal(ondeNoEdital(q("EEAR", m, t, st)), esperado, st);
});

test("nenhuma questão da EEAR se perde nem conta duas vezes", () => {
  const lote = [q("EEAR", "Funções", "Álgebra", "Funções"), q("EEAR", "Trigonometria", "Trigonometria", "Ciclo"), q("EEAR", "Álgebra", "Álgebra", "Estatística"), q("ITA", "Funções", "Álgebra", "Funções")];
  const plano = planoDe("EEAR", lote);
  const ids = [...plano.blocos.flatMap((b) => b.assuntos.flatMap((a) => a.ids)), ...plano.sobra];
  assert.equal(plano.total, 3);
  assert.deepEqual(ids.sort((a, b) => a - b), lote.slice(0, 3).map((x) => x.id));
  assert.equal(plano.blocos.length, 7, "as matérias do edital aparecem sempre, mesmo sem questão");
});

test("cada prova só recebe o que está no edital dela", () => {
  const derivada = (banca) => ondeNoEdital(q(banca, "Cálculo", "Cálculo", "Derivadas"));
  assert.equal(derivada("Escola Naval"), "Cálculo: Derivadas");
  assert.equal(derivada("ITA"), "sobra");
  const elipse = (banca) => ondeNoEdital(q(banca, "Geometria Analítica", "Geometria Analítica", "Elipse"));
  assert.equal(elipse("EsPCEx"), "Geometria analítica: Elipse, hipérbole e parábola");
  assert.equal(elipse("EEAR"), "sobra");
  assert.equal(ondeNoEdital(q("Colégio Naval", "Álgebra", "Álgebra", "Equações do 2º Grau")), "Funções: Equação e função do 2º grau");
  assert.equal(ondeNoEdital(q("AFA", "Funções", "Geral", "Geral")), "sobra", "etiqueta genérica não vira assunto");
});

test("prova sem assunto no banco vira plano por ano, da mais nova para a mais velha", () => {
  const enem = (ano) => q("ENEM", "Matemática Básica", "Matemática Básica", "ENEM Oficial", { ano });
  const lote = [enem(2019), enem(2023), enem(2019)];
  const plano = planoDe("ENEM", lote);
  assert.equal(plano.documento, null);
  assert.deepEqual(plano.blocos[0].assuntos, [{ nome: "Prova de 2023", ids: [lote[1].id] }, { nome: "Prova de 2019", ids: [lote[0].id, lote[2].id] }]);
});

test("a grade separa CEDERJ de outras provas e deixa olimpíada de fora", () => {
  const cederj = (m, t, st) => q("CEDERJ", m, t, st, { categoria_banca: "Vestibular & Superior" });
  const green = cederj("Cálculo 3", "Teoremas Integrais do Cálculo Vetorial", "Teorema de Green");
  const lagrange = cederj("Cálculo 3", "Máximos e Mínimos", "Multiplicadores de Lagrange");
  const ita = q("ITA", "Geometria Plana", "Geometria Plana", "Triângulos");
  const vaga = q("FUVEST", "Geometria Plana", "Geral", "Vestibular FUVEST", { categoria_banca: "Vestibular & Superior" });
  const imo = q("IMO", "Geometria Plana", "Geometria Plana", "Triângulos", { categoria_banca: "Olimpíadas" });
  const grade = p.planoDaGrade([green, lagrange, ita, vaga, imo]);
  const de = (nome) => grade.find((c) => c.nome === nome);
  assert.deepEqual(de("Cálculo IV").cederj.flatMap((a) => a.ids), [green.id]);
  assert.deepEqual(de("Cálculo III").cederj, [{ nome: "Máximos, mínimos e Lagrange", ids: [lagrange.id] }]);
  assert.deepEqual(de("Geometria Plana").outras, [{ nome: "Triângulos e semelhança", ids: [ita.id] }, { nome: "Outros assuntos", ids: [vaga.id] }]);
  assert.equal(de("Fundamentos de Análise Real").cederj.length + de("Fundamentos de Análise Real").outras.length, 0);
});

test("a sessão começa pelo que a pessoa ainda não fez", () => {
  const ids = Array.from({ length: 14 }, (_, i) => i + 1);
  assert.deepEqual(p.proximas(ids, new Set([1, 2])), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(p.proximas([1, 2, 3], new Set([1])), [2, 3, 1]);
  const grande = { nome: "A", ids: [1, 2, 3] }, pequeno = { nome: "B", ids: [4] };
  assert.equal(p.comecePor([pequeno, grande], new Set()), grande);
  assert.equal(p.comecePor([pequeno, grande], new Set([1, 2, 3])), pequeno);
  assert.equal(p.comecePor([pequeno], new Set([4])), null);
  assert.equal(p.comecePor([{ nome: p.SEM_ASSUNTO, ids: [7, 8, 9, 10] }, pequeno], new Set()), pequeno, "o balde sem assunto nunca é a sugestão");
});

test("escolha guardada estragada não derruba a página", () => {
  assert.equal(p.lerEscolha("{"), null);
  assert.equal(p.lerEscolha(null), null);
  assert.deepEqual(p.lerEscolha('{"tipo":"grade","cadeiras":["EAD01085","inventada",3]}'), { tipo: "grade", cadeiras: ["EAD01085"], prova: "EEAR" });
  assert.equal(p.lerEscolha('{"tipo":"edital","cadeiras":[],"prova":"ITA"}').prova, "ITA");
  assert.equal(p.lerEscolha('{"tipo":"edital","cadeiras":[],"prova":"Inventada"}').prova, "EEAR");
});
