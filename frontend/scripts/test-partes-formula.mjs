import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import katex from "katex";
import ts from "typescript";

const fonte = await readFile(new URL("../lib/partes-formula.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
const { partesDaFormula, trechosDaParte, fraseDaParte, fraseCrua, quebrarNoSinal, fracaoCheia } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("duas igualdades viram duas partes, mesmo com \\left( em uma delas", () => {
  assert.deepEqual(partesDaFormula(String.raw`dS = \sqrt{a}\,dx, \qquad d\vec{S} = \left(-\frac{a}{b}, \; 1\right)dx`), [
    String.raw`dS = \sqrt{a}\,dx,`,
    String.raw`d\vec{S} = \left(-\frac{a}{b}, \; 1\right)dx`,
  ]);
});

test("o \\quad de dentro de matriz, chave ou parêntese não corta a fórmula", () => {
  for (const f of [String.raw`\begin{cases} a \quad b \\ c \quad d \end{cases}`, String.raw`\text{x \quad y}`, String.raw`\left(a \quad b\right)`, String.raw`x \in \,]a, b[ \quad y`])
    assert.deepEqual(partesDaFormula(f), [f]);
});

test("cada trecho novo começa no sinal, e só fora dos parênteses", () => {
  assert.deepEqual(trechosDaParte("a = b = c"), ["a", "{}= b", "{}= c"]);
  assert.deepEqual(trechosDaParte("P(X = k) = p_{k=1}"), ["P(X = k)", "{}= p_{k=1}"]);
  assert.deepEqual(trechosDaParte("= b"), ["= b"]);
  assert.deepEqual(trechosDaParte(String.raw`a \not= b`), [String.raw`a \not= b`]);
  assert.deepEqual(trechosDaParte(String.raw`a \le b \ge c`), ["a", String.raw`{}\le b`, String.raw`{}\ge c`]);
  assert.deepEqual(trechosDaParte("f := g"), ["f", "{}:= g"]);
});

test("frase dentro de \\text vira texto, que desce de linha; um \"se\" continua na conta", () => {
  assert.deepEqual(fraseDaParte(String.raw`\text{Locus dos pontos que veem } AB \text{ sob o mesmo ângulo}`), [
    { conta: false, texto: "Locus dos pontos que veem " },
    { conta: true, texto: "AB" },
    { conta: false, texto: " sob o mesmo ângulo" },
  ]);
  assert.equal(fraseDaParte(String.raw`x = 1 \text{ se } y > 0`), null);
});

test("frase escrita como conta é reconhecida, e conta com nome comprido não", () => {
  assert.equal(fraseCrua("Existem infinitos números primos"), "Existem infinitos números primos");
  assert.equal(fraseCrua(String.raw`Se a, b, c em PG, então b^2 = ac`), "Se a, b, c em PG, então b^2 = ac");
  for (const f of ["V = A_{base} \\cdot h", "K^2 = (p-a)(p-b) - abcd", String.raw`\operatorname{posto}_{linhas}(A) = \operatorname{posto}_{colunas}(A)`, String.raw`ABCD \text{ inscritível} \iff AC = BD`])
    assert.equal(fraseCrua(f), null);
});

test("no meio do texto, a conta desce antes do sinal e nunca depois", () => {
  const html = katex.renderToString(quebrarNoSinal(String.raw`A = \frac{a+1}{a} \le 2`), { throwOnError: true, output: "html" });
  // Cada pedaço que pode descer: "A", "= fração", "≤ 2"
  assert.equal(html.match(/class="katex-base"/g).length, 3);
  assert.equal(quebrarNoSinal("{}= b").includes("allowbreak"), false);
  assert.equal(quebrarNoSinal("P(X = k)"), "P(X = k)");
  assert.equal(quebrarNoSinal(String.raw`\sum_{k=1}^{n} k`), String.raw`\sum_{k=1}^{n} k`);
  assert.equal(quebrarNoSinal("]a, b["), "]a, b[");
});

test("só a fração solta cresce; a de expoente ou raiz fica", () => {
  assert.equal(fracaoCheia(String.raw`\frac{1}{2} + e^{\frac{1}{3}} + \sqrt{\frac{1}{4}}`), String.raw`\dfrac{1}{2} + e^{\frac{1}{3}} + \sqrt{\frac{1}{4}}`);
});
