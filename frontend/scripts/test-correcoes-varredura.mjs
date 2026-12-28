// Erros achados na varredura do site de 22/12: texto cru, busca sem acento e perda da prova ao recarregar.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const ler = (arquivo) => readFile(new URL(`../lib/${arquivo}`, import.meta.url), "utf8");
const paraJs = (fonte) => ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const url = (js) => `data:text/javascript;base64,${Buffer.from(js).toString("base64")}`;

const parser = url(paraJs(await ler("math-parser.ts")));
const { renderMathText } = await import(url(paraJs(await ler("math-sanitize.ts")).replace(/from "\.\/math-parser"/g, `from "${parser}"`)));
const { pedacosDaProsa } = await import(url(paraJs(await ler("prosa-matematica.ts"))));
const sessao = await import(url(paraJs(await ler("sessao-resolver.ts"))));
const filtros = await ler("question-filters.ts");
const { padraoDeBusca, condicaoDeBusca } = await import(
  url(paraJs(filtros.slice(filtros.indexOf("export function escapePostgrestQuoted"), filtros.indexOf("export function buildPreferMateriaClause")))),
);

const textos = (t) => renderMathText(t).filter((p) => p.type === "text").map((p) => p.content).join("|");

test("espaçamento de LaTeX e negrito com fórmula dentro não sobram na tela", () => {
  const saida = textos("\\vspace{1.5mm}**1.** **Construção de $F(x,y)$:**\nfim");
  assert.equal(saida, "**1.** **Construção de **|**:**\nfim");
  assert.equal(textos("\\noindent Seja $x$"), " Seja ");
});

test("negrito sem fórmula e asterisco dentro de fórmula ficam como estavam", () => {
  assert.equal(textos("**a** e **b** com $x$ no **meio**"), "**a** e **b** com | no **meio**");
  assert.deepEqual(renderMathText("nada $2**3$ aqui").find((p) => p.type === "inline").content, "2**3");
});

test("lacuna e símbolo fora de fórmula viram símbolo", () => {
  assert.equal(textos("O valor é \\underline{\\hspace{2em}}."), "O valor é ______.");
  assert.equal(textos("sabendo que C ∈ r e D ∈ s."), "sabendo que C ∈ r e D ∈ s.");
  assert.equal(textos("mede 7 cm × 4 cm × 4 cm"), "mede 7 cm × 4 cm × 4 cm");
  assert.equal(textos("parábola y = ax^2 + bx^{3}, com a^2b^2 e x^10"), "parábola y = ax² + bx³, com a²b² e x^10");
  assert.equal(renderMathText("vale $x^2$").find((p) => p.type === "inline").content, "x^2");
  assert.equal(renderMathText("vale $a \\le b$").find((p) => p.type === "inline").content, "a \\le b");
});

test("a conta escrita à mão no lema vira fórmula e a frase continua igual", () => {
  const p = pedacosDaProsa("Distância de P(x_0, y_0) à reta em R^2");
  assert.ok(p.some((x) => x.conta && x.texto === "P(x_{0}, y_{0})"));
  assert.ok(p.some((x) => x.conta && x.texto === "R^{2}"));
  assert.equal(p[0].texto.startsWith("Distância de"), true);
  assert.deepEqual(pedacosDaProsa("Teorema de Pitágoras").map((x) => x.conta), [false]);
});

test("busca acha com e sem acento, e o que a pessoa digita não vira comando", () => {
  assert.equal(padraoDeBusca("equacao"), padraoDeBusca("EQUAÇÃO".toLowerCase()));
  const re = new RegExp(padraoDeBusca("funcao  quadratica"), "iu");
  assert.ok(re.test("Função quadrática"));
  assert.ok(re.test("FUNÇÃO\nQUADRÁTICA"));
  assert.ok(new RegExp(padraoDeBusca("f(x) = x^2 + [1]"), "iu").test("f(x) = x^2 + [1]"));
  assert.equal(new RegExp(padraoDeBusca("a.b"), "iu").test("axb"), false);
  assert.ok(condicaoDeBusca("topico", 'x"y').startsWith('topico.imatch."x\\"y'));
});

const traco = { id: "a", tool: "pen", color: "#fff", baseWidth: 2, points: [{ x: 1.26, y: 2, pressure: 0.555 }, { x: 3, y: 4, pressure: 1 }] };

test("rascunho da lousa vai e volta, e texto estragado não derruba a tela", () => {
  const volta = sessao.desempacotarLousa(sessao.empacotarLousa({ tracos: [traco], paginas: 3 }));
  assert.equal(volta.paginas, 3);
  assert.deepEqual(volta.tracos[0].points, [{ x: 1.3, y: 2, pressure: 0.56 }, { x: 3, y: 4, pressure: 1 }]);
  for (const ruim of [null, "", "{", "{}", '{"t":[[1]]}', '{"t":[["pen","#fff",2,[1,2]]]}', '{"t":[["pen","#fff",2,[1,null,3]]]}']) assert.equal(sessao.desempacotarLousa(ruim), null);
});

test("progresso só volta para a mesma sessão, e aba cheia não quebra", () => {
  const guardado = new Map();
  let cheia = false;
  const aba = {
    getItem: (k) => guardado.get(k) ?? null,
    setItem: (k, v) => {
      if (cheia && !guardado.has(k)) throw new Error("QuotaExceededError");
      guardado.set(k, v);
    },
    removeItem: (k) => void guardado.delete(k),
  };
  globalThis.window = { sessionStorage: aba };
  try {
    sessao.guardarProgresso("simulado-1", { answers: { 7: "B" } });
    assert.deepEqual(sessao.lerProgresso("simulado-1"), { answers: { 7: "B" } });
    assert.equal(sessao.lerProgresso("simulado-2"), null);
    sessao.guardarLousa("simulado-1", 7, { tracos: [traco] });
    assert.equal(sessao.lerLousa("simulado-1", 7).tracos.length, 1);
    assert.equal(sessao.lerLousa("avulsa", 7), null);
    cheia = true;
    assert.doesNotThrow(() => sessao.guardarLousa("simulado-1", 8, { tracos: [traco] }));
    sessao.guardarLousa("simulado-1", 7, { tracos: [] });
    assert.equal(sessao.lerLousa("simulado-1", 7), null);
  } finally {
    delete globalThis.window;
  }
});

test("conta curta no nome do lema também vira fórmula", () => {
  const contas = (t) => pedacosDaProsa(t).filter((x) => x.conta).map((x) => x.texto.replace(/\s+/g, " ").trim());
  assert.deepEqual(contas("A base média (B + b)/2 do trapézio"), ["(B + b) / 2"]);
  assert.deepEqual(contas("Quando distribuem-se n+1 objetos em n recipientes"), ["n + 1"]);
  assert.deepEqual(contas("Raiz complexa a + bi de um polinômio real"), ["a + bi"]);
  assert.deepEqual(contas("Cateto |r1 - r2| no triângulo"), ["|r_{1} - r_{2}|"]);
});

test("o nome não repete a mesma conta entre parênteses", () => {
  const nome = (t) => pedacosDaProsa(t).map((x) => (x.conta ? `$${x.texto.replace(/\s+/g, " ")}$` : x.texto)).join("");
  assert.equal(nome("Integral de 1/x (1/x)"), "Integral de $1 / x$");
  assert.equal(nome("Integral de √x (\\sqrt{x})"), "Integral de $\\sqrt{x}$");
  assert.equal(nome("Integral de x ln x (x \\ln x)"), "Integral de $x\\,\\ln x$");
  // Parênteses que dizem outra coisa ficam
  assert.match(nome("Derivada de Recíproco (1/x)"), /Recíproco \$\(1 \/ x\)\$/);
});

test("nome com traço ou barra não é conta", () => {
  for (const t of ["Triângulo 30-60-90", "Regra 68-95-99,7", "Intervalos de confiança e testes A/B", "Ângulos Interna/Externa", "Provas IME/ITA", "Teorema de Bolzano-Weierstrass"])
    assert.equal(pedacosDaProsa(t).some((x) => x.conta), false, t);
  assert.match(pedacosDaProsa("Quando z^n = 1 (com omega = cis(2pi/n))").map((x) => (x.conta ? "#" : x.texto)).join(""), /\(com #\)/);
});

test("norma e função que não fechou", () => {
  const contas = (t) => pedacosDaProsa(t).filter((x) => x.conta).map((x) => x.texto.replace(/\s+/g, " ").trim());
  assert.deepEqual(contas("o módulo do produto vetorial ||u x v|| (ou vice-versa)"), ["\\|u \\times v\\|"]);
  assert.deepEqual(contas("Maximizar a log-verossimilhança ln P(y|x, w) equivale"), []);
});

test("banco de questões só mostra o seletor de prova depois que as bancas carregam", async () => {
  const codigo = await readFile(new URL("../app/(app)/questoes/page.tsx", import.meta.url), "utf8");
  assert.match(codigo, /const passo =\s*perfilAtivoDescricao \|\| !bancasDisponiveis\.length \|\| !soProva \? null/);
  assert.doesNotMatch(codigo, /const provasDoComeco = bancasDisponiveis\.length\s*\?/);
});

test("resolver não volta para standby quando uma carga anterior foi cancelada", async () => {
  const codigo = await readFile(new URL("../app/(app)/resolver/page.tsx", import.meta.url), "utf8");
  const caso4 = codigo.slice(codigo.indexOf("// CASO 4:"), codigo.indexOf("// Se não houver filtros ou a busca customizada"));
  assert.match(caso4, /if \(ignore\) return;\s*setSessionMode\("standby"\);\s*setLoading\(false\);/);
  const caso2 = codigo.slice(codigo.indexOf("// CASO 2:"), codigo.indexOf("// CASO 3:"));
  assert.match(caso2, /const data = await res\.json\(\);\s*if \(ignore\) return;/);
  const caso3 = codigo.slice(codigo.indexOf("// CASO 3:"), codigo.indexOf("// CASO 4:"));
  assert.match(caso3, /const data = await res\.json\(\);\s*if \(ignore\) return;/);
});

test("rotas com cliente Supabase de sessão não usam cache público compartilhado", async () => {
  const stats = await readFile(new URL("../app/api/stats/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(stats, /s-maxage|stale-while-revalidate/);
  assert.match(stats, /"Cache-Control":\s*"no-store"/);
  const questions = await readFile(new URL("../app/api/questions/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(questions, /public,\s*s-maxage/);
  assert.match(questions, /"Cache-Control":\s*"private, no-store"/);
  assert.match(questions, /Vary:\s*"Cookie"/);
});
