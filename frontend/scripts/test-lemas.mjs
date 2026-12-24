import assert from "node:assert/strict";
import test from "node:test";
import { readFile, readdir } from "node:fs/promises";
import katex from "katex";
import ts from "typescript";

const fonte = await readFile(new URL("../lib/lemas.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
const { codigoDoEndereco, enderecoLema, lemaConferido, lemasComNome, porTopico, procurarLemas, textoSimples, vizinhos } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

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
  const angulos = lemasComNome([30, 60, 180, 37, 53].map((g) => linha(`L${g}`, `Valor de seno de ${g}°`, { topico: "Ângulos Notáveis" })));
  assert.deepEqual(porTopico(angulos)[0][1].map((l) => l.codigo), ["L30", "L37", "L53", "L60", "L180"]);
});

test("o lema só aparece na questão depois de conferido", () => {
  assert.equal(lemaConferido({ lema_codigo: "LEMA-0001", lema_provenance: "unassigned" }), false);
  assert.equal(lemaConferido({ lema_codigo: "LEMA-0001" }), false);
  assert.equal(lemaConferido({ lema_codigo: null, lema_provenance: "human_verified" }), false);
  assert.equal(lemaConferido({ lema_codigo: "LEMA-0001", lema_provenance: "human_verified" }), true);
});

const carregar = async (caminho) => {
  const codigo = ts.transpileModule(await readFile(new URL(caminho, import.meta.url), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(codigo).toString("base64")}`);
};
const { fracoes } = await carregar("../lib/fracoes.ts");
const { prosaMatematica } = await carregar("../lib/prosa-matematica.ts");
const { CONSTELACOES, proximaQuestao } = await carregar("../components/landing/constelacoes.ts");
const { ASSUNTOS, abrirResumo, resumir } = await carregar("../components/landing/dados.ts");

test("divisão com barra vira fração em pé, com os parênteses que sobram fora", () => {
  const casos = {
    "\\frac{d}{dx}(\\ln(ax)) = 1/x": "\\frac{d}{dx}(\\ln(ax)) = \\frac{1}{x}",
    "\\frac{d}{dx}(1/x) = -1/x^2": "\\frac{d}{dx}\\left(\\frac{1}{x}\\right) = -\\frac{1}{x^2}",
    "\\int (2x+1)/(x^2+x+1) \\, dx": "\\int \\frac{2x+1}{x^2+x+1} \\, dx",
    "-1/(1+x)^2": "-\\frac{1}{(1+x)^2}",
    "\\log_a x = \\ln x / \\ln a": "\\log_a x = \\frac{\\ln x}{\\ln a}",
    "2/\\sin 2x": "\\frac{2}{\\sin 2x}",
    "P(A|B) = P(A∩B)/P(B), P(B)>0": "P(A|B) = \\frac{P(A∩B)}{P(B)}, P(B)>0",
    "|z_1/z_2| = |z_1|/|z_2|": "\\left|\\frac{z_1}{z_2}\\right| = \\frac{|z_1|}{|z_2|}",
    "\\lfloor n/p^k \\rfloor": "\\left\\lfloor \\frac{n}{p^k} \\right\\rfloor",
    "e^{-λ}λ^k/k!": "\\frac{e^{-λ}λ^k}{k!}",
    "x \\in [0, 1/2)": "x \\in [0, \\frac{1}{2})",
    "a/b/c": "\\frac{\\frac{a}{b}}{c}",
    "\\left(1 + p/100\\right)^n": "\\left(1 + \\frac{p}{100}\\right)^n",
  };
  for (const [de, para] of Object.entries(casos)) assert.equal(fracoes(de), para);
});

test("expoente, índice, texto e conta ambígua ficam como vieram", () => {
  for (const f of ["\\sqrt[n]{a} = a^{1/n}", "x_{(n+1)/2}", "\\frac{3a^2}{4\\tan(\\pi/3)}", "\\text{km/h}", "1/2x", "1/a(b+c)", "1/", "/x", "\\begin{cases} 1/x & x>0 \\end{cases}", "x^2"]) assert.equal(fracoes(f), f);
});

test("símbolo escrito como caractere também vira conta no meio da frase", () => {
  const casos = {
    "Se α é irracional, |α − p/q| < 1/q^(2+ε) tem soluções.": "Se α é irracional, $|\\alpha  - p / q| < 1 / q^{2 + \\varepsilon }$ tem soluções.",
    "Σ(−1)^n a_n converge": "$\\sum (-1)^{n}\\,a_{n}$ converge",
    "tem tamanho C(n, ⌊n/2⌋).": "tem tamanho $C(n, \\lfloor n / 2 \\rfloor)$.",
    "A letra π e a letra Δ na frase": "A letra π e a letra Δ na frase",
  };
  for (const [de, para] of Object.entries(casos)) assert.equal(prosaMatematica(de), para);
});

test("cada visita abre a questão seguinte, e a primeira vai no sorteio", () => {
  assert.equal(proximaQuestao("3", 12), 4);
  assert.equal(proximaQuestao("11", 12), 0);
  for (const estranho of [null, "", "abc", "-1", "99", "1.5"]) assert.equal(proximaQuestao(estranho, 12, () => 0.5), 6);
  assert.equal(proximaQuestao(null, 12, () => 0.9999), 11);
});

test("as questões do mapa: resposta refeita na conta, erros que não acusam a certa e dicas sem o resultado", () => {
  const log = (b, x) => Math.log(x) / Math.log(b);
  const naConta = [
    Math.sqrt(21 * 8 * 7 * 6) / 21,
    100 * (1 - 1 / 1.25),
    1 + 4 + 9,
    35 - 4,
    1.2 ** 2 - 1,
    Number(7n ** 2026n % 10n),
    Math.abs(3 * 5 + 4 * 5 - 10) / Math.hypot(3, 4),
    Math.max(...Array.from({ length: 401 }, (_, i) => (i / 20) * (20 - i / 20))),
    2 * Math.log(1) + 1,
    log(2, 3) * log(3, 8),
    ((5 * Math.sqrt(3)) / Math.sqrt(3)) ** 3,
    2 ** 3 / 2,
  ];
  assert.equal(CONSTELACOES.length, naConta.length);
  CONSTELACOES.forEach((c, i) => {
    assert.ok(Math.abs(c.resposta - naConta[i]) < 1e-9, `${c.pergunta} ${naConta[i]}`);
    assert.ok(!(c.resposta in c.erros), c.pergunta);
    const soNumero = new RegExp(`(?<![\\d,])${String(c.resposta).replace(".", ",")}(?![\\d,%])`);
    for (const t of c.dicas) assert.ok(!soNumero.test(t) || c.pergunta.includes(String(c.resposta)), `${c.pergunta} | ${t}`);
    assert.equal(c.nos.filter((n) => n.lema).length, 2);
  });
  assert.equal(new Set(CONSTELACOES.map((c) => c.pergunta)).size, CONSTELACOES.length);
});

test("os pontos vão com a página em uma letra cada e voltam na mesma ordem dos lemas", () => {
  const lemas = [...ASSUNTOS, "Cálculo", "Matéria nova", "Álgebra"].map((m, i) => [`Lema ${i}`, m, "Quando usar", "$$x$$", "Por que vale", `LEMA-${i}`]);
  const inicio = resumir({ total: 7, provas: { ITA: { Cálculo: 7 } }, lemas });
  assert.equal(inicio.pontos.length, lemas.length);
  const volta = abrirResumo(JSON.parse(JSON.stringify(inicio)));
  assert.deepEqual({ total: volta.total, provas: volta.provas }, { total: 7, provas: { ITA: { Cálculo: 7 } } });
  assert.deepEqual(volta.lemas.map((l) => l[1]), lemas.map((l) => (ASSUNTOS.includes(l[1]) ? l[1] : "")));
  assert.ok(volta.lemas.every((l) => l[0] === "" && l[3] === ""));
});

test("todo exemplo de lema está completo, desenha as fórmulas e bate com o arquivo que tem as contas", async () => {
  const pasta = new URL("../public/exemplos/", import.meta.url);
  const publicos = new Map();
  for (const arquivo of await readdir(pasta))
    for (const [codigo, exemplo] of Object.entries(JSON.parse(await readFile(new URL(arquivo, pasta), "utf8")))) {
      assert.ok(!publicos.has(codigo), `${codigo} em duas matérias`);
      publicos.set(codigo, exemplo);
    }
  const linhas = (await readFile(new URL("../../data/repertorio/exemplos_lemas.jsonl", import.meta.url), "utf8")).trim().split(/\r?\n/).map((l) => JSON.parse(l));
  const comExemplo = linhas.filter((l) => !l.lema_errado);
  assert.equal(publicos.size, comExemplo.length);
  for (const l of comExemplo) {
    const exemplo = publicos.get(l.codigo);
    assert.deepEqual(exemplo, [l.enunciado, l.resolucao, l.resposta], l.codigo);
    assert.match(l.conta, /assert/, l.codigo);
    for (const texto of exemplo) {
      assert.ok(texto && !/[\u2013\u2014]/.test(texto), `${l.codigo}: ${texto}`);
      const partes = texto.split("$");
      assert.equal(partes.length % 2, 1, `${l.codigo}: cifrão sem par`);
      partes.forEach((p, i) => i % 2 && katex.renderToString(p, { throwOnError: true, strict: "ignore" }));
    }
  }
  // Lema com enunciado errado não ganha exemplo até alguém corrigir
  for (const l of linhas.filter((x) => x.lema_errado)) assert.ok(!publicos.has(l.codigo), l.codigo);
});

test("cada matéria aponta para um arquivo de exemplos que existe", async () => {
  const js = ts.transpileModule(await readFile(new URL("../lib/exemplos.ts", import.meta.url), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const { arquivoDeExemplos, arquivoDeFiguras, MATERIAS_COM_FIGURA, colarPontuacao } = await import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
  assert.equal(colarPontuacao("Se $x=1$, ache $y$ e $z$?"), "Se $x=1\\text{,}$ ache $y$ e $z\\text{?}$");
  const dados = await readFile(new URL("../components/landing/dados.ts", import.meta.url), "utf8");
  const assuntos = [...dados.match(/ASSUNTOS[^=]*= \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.equal(assuntos.length, 12);
  assert.deepEqual(assuntos.map(arquivoDeFiguras).filter(Boolean).length, MATERIAS_COM_FIGURA.length);
  for (const m of MATERIAS_COM_FIGURA) await readFile(new URL(`../public${arquivoDeFiguras(m)}`, import.meta.url));
  for (const a of assuntos) assert.ok(Object.keys(JSON.parse(await readFile(new URL(`../public${arquivoDeExemplos(a)}`, import.meta.url), "utf8"))).length, a);
});

test("as figuras são só desenho, estão em dia com os lotes e não entregam a resposta no enunciado", async () => {
  const { execFileSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  execFileSync(process.execPath, [fileURLToPath(new URL("../../scripts/tools/figuras/monta.mjs", import.meta.url)), "--so-conferir"]);
  const pasta = new URL("../public/figuras/", import.meta.url);
  const arquivos = await readdir(pasta);
  assert.deepEqual(arquivos.sort(), ["geometria-analitica.json", "geometria-espacial.json", "geometria-plana.json", "trigonometria.json"]);
  for (const arquivo of arquivos) {
    const exemplos = JSON.parse(await readFile(new URL(`../public/exemplos/${arquivo}`, import.meta.url), "utf8"));
    for (const [codigo, figura] of Object.entries(JSON.parse(await readFile(new URL(arquivo, pasta), "utf8")))) {
      assert.ok(exemplos[codigo], `${codigo} sem exemplo`);
      assert.equal(figura.length, 7, codigo);
      const [largura, altura, descricao, dado, pergunta] = figura;
      assert.ok(largura > 0 && altura > 0 && largura <= 440, codigo);
      assert.ok(descricao.length > 10 && !/[\u2013\u2014<>"]/.test(descricao), `${codigo}: ${descricao}`);
      const desenho = figura.slice(3).join("");
      for (const [, tag] of desenho.matchAll(/<\/?([a-zA-Z]+)/g)) assert.ok(["path", "circle", "line", "polyline", "polygon", "ellipse", "rect", "text", "tspan", "g"].includes(tag), `${codigo}: ${tag}`);
      assert.doesNotMatch(desenho, /\son\w+=|href|style=|NaN|undefined|Infinity/, codigo);
      // O que a resolução descobre só pode estar nas camadas da resolução
      assert.doesNotMatch(dado + pergunta, /class="[^"]*\bsol/, codigo);
    }
  }
});

test("a página do lema tem o nome no endereço, e o número leva de volta ao código", () => {
  const casos = [
    [{ titulo: "Lei dos Cossenos", codigo: "LEMA-0073" }, "/lemas/lei-dos-cossenos-0073"],
    [{ titulo: "Derivada de Raiz cúbica (\\sqrt[3]{x})", codigo: "LEMA-2100" }, "/lemas/derivada-de-raiz-cubica-sqrt-3-x-2100"],
    [{ titulo: "", codigo: "LEMA-2100" }, "/lemas/2100"],
  ];
  for (const [lema, endereco] of casos) {
    assert.equal(enderecoLema(lema), endereco);
    assert.equal(codigoDoEndereco(endereco.slice(7)), lema.codigo);
  }
  const comprido = enderecoLema({ titulo: "palavra ".repeat(20), codigo: "LEMA-1000" });
  assert.match(comprido, /^\/lemas\/(palavra-)+1000$/);
  assert.ok(comprido.length < 90);
  assert.equal(codigoDoEndereco("lei-dos-cossenos"), null);
});

test("na busca do Google o nome sai sem código de fórmula", () => {
  assert.equal(textoSimples("Raiz cúbica (\\sqrt[3]{x})"), "Raiz cúbica (∛x)");
  assert.equal(textoSimples("Quadrado do seno (\\sin^2 x)"), "Quadrado do seno (sen² x)");
  assert.equal(textoSimples("Desigualdade de Euler R >= 2r_a"), "Desigualdade de Euler R ≥ 2ra");
  assert.equal(textoSimples("Potência ^{10} e ^{-1}"), "Potência ¹⁰ e ⁻¹");
});

test("seguindo o Veja também se chega a todos os lemas da matéria", () => {
  const lemas = lemasComNome(["B", "A", "B", "C", "A"].map((topico, i) => linha(`LEMA-000${i}`, `Nome ${i}`, { topico })));
  const vistos = new Set();
  for (let l = lemas[0]; !vistos.has(l.codigo); l = vizinhos(lemas, l, 2)[0]) vistos.add(l.codigo);
  assert.equal(vistos.size, lemas.length);
});
