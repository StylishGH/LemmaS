// O que oito visitantes acharam em 22/12: IA que validava resposta errada ou contava o gabarito, tabela em texto cru e questão anulada.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const ler = (arquivo) => readFile(new URL(`../${arquivo}`, import.meta.url), "utf8");
const url = (fonte) => `data:text/javascript;base64,${Buffer.from(ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText).toString("base64")}`;
const abrir = async (arquivo, trocas = {}) => {
  let fonte = await ler(arquivo);
  for (const [de, para] of Object.entries(trocas)) fonte = fonte.replace(JSON.stringify(de), JSON.stringify(url(await ler(para))));
  return import(url(fonte));
};

const { protegerResposta, semResposta, soResultado } = await abrir("lib/avaliacao-sem-resposta.ts");
const { limparResolucao, resolucaoEmPortugues } = await abrir("lib/resolucao-guardada.ts");
const { foiAnulada, gabaritoParaMostrar } = await abrir("lib/gabarito.ts");
const { separarTabelas } = await abrir("lib/tabela-markdown.ts");
const { extrairEnunciadoEAlternativas } = await abrir("lib/math-parser.ts");
const { lerFiltro } = await abrir("lib/ultimo-filtro.ts");
const { proximaVolta } = await abrir("lib/painel.ts");
const { enderecoDaFigura, sobreAFigura } = await abrir("lib/questao-de-referencia.ts", { "./image-url": "lib/image-url.ts" });

test("escrever só o resultado na lousa não rende parecer nem gabarito", () => {
  for (const t of ["92", "$92$", "x = 7", "letra C", "$\\text{E}$", "17,5"]) assert.equal(soResultado(t), true, t);
  for (const t of ["46 \\cdot 2 = 92", "x + 3 = 10", "", null]) assert.equal(soResultado(t), false, String(t));
  const a = protegerResposta({ veredito: "incorreto", transcricao_latex: "92", feedback_latex: "A alternativa correta é (E).", dica_proximo_passo: "Use $T = 46 \\cdot 2$" });
  assert.equal(a.veredito, "sem_desenvolvimento");
  assert.equal(a.transcricao_latex, "92");
  assert.doesNotMatch(JSON.stringify(a), /\(E\)|46/);
});

test("enquanto não está certa, a leitura não conta a resposta", () => {
  assert.equal(semResposta("A soma está certa até aqui. A alternativa correta é (E). Reveja o sinal de $x = 2.5$."), "A soma está certa até aqui. Reveja o sinal de $x = 2.5$.");
  const a = protegerResposta({ veredito: "parcial", transcricao_latex: "a+b=c", feedback_latex: "O gabarito é 15.", diagnostico: "O gabarito é 15.", minha_conta: "n = 15", minha_resposta: "15", etapas_corretas: ["Montou a soma", "A resposta correta é 15"] });
  assert.doesNotMatch(JSON.stringify(a), /15/);
  assert.deepEqual(a.etapas_corretas, ["Montou a soma"]);
  assert.ok(a.feedback_latex);
});

test("o número que a IA achou não escapa na dica", () => {
  const a = { veredito: "parcial", transcricao_latex: "", feedback_latex: "A desigualdade é estrita.", dica_proximo_passo: "Releia o sinal. Calcule para $n = 15$.", minha_resposta: "$n = 15$" };
  assert.equal(protegerResposta(a, "maior que $119$ e eu achei 14").dica_proximo_passo, "Releia o sinal.");
  // Se o aluno já escreveu 15, não é segredo
  assert.match(protegerResposta(a, "achei n = 15").dica_proximo_passo, /15/);
  const b = { ...a, minha_resposta: "3", dica_proximo_passo: "Divida por 3. Assim $x = 3$. Some $y = 3x$." };
  assert.equal(protegerResposta(b, "x + 1 = 4").dica_proximo_passo, "Divida por 3. Some $y = 3x$.");
});

test("aprovado só fica de pé quando a resposta final bate com a conta da IA", () => {
  const base = { veredito: "aprovado", resultado_final_correto: true, transcricao_latex: "(n^2+3n)/2 > 119, n = 14", feedback_latex: "Rigorosa e correta.", minha_resposta: "15" };
  const barrada = protegerResposta({ ...base, respostas_iguais: false });
  assert.equal(barrada.veredito, "parcial");
  assert.equal(barrada.resultado_final_correto, false);
  assert.doesNotMatch(JSON.stringify(barrada), /15|Rigorosa/);
  assert.equal(protegerResposta({ ...base, respostas_iguais: "false" }).veredito, "parcial");
  const certa = protegerResposta({ ...base, respostas_iguais: true });
  assert.equal(certa.veredito, "aprovado");
  assert.equal("minha_resposta" in certa, false);
});

test("questão anulada não tem certo nem errado, e etiqueta do banco não vira gabarito", () => {
  assert.equal(foiAnulada("ANULADA"), true);
  assert.equal(foiAnulada("A"), false);
  assert.equal(gabaritoParaMostrar("Discursiva"), undefined);
  assert.equal(gabaritoParaMostrar("Sem Gabarito Oficial"), undefined);
  assert.equal(gabaritoParaMostrar(" C "), "C");
  assert.match(gabaritoParaMostrar("ANULADA"), /anulada/);
});

test("resolução guardada só aparece direto quando já está em português", () => {
  const nossa = "Seja $x$ o número de copos. Logo, a soma é $2x$ e a equação fica $2x = 10$. Portanto, temos $x = 5$, que também é a resposta da questão, pois $x$ é inteiro.";
  assert.equal(resolucaoEmPortugues(nossa), true);
  for (const outra of [
    "Assume that $a \\ge b$. Since the coefficients are nonnegative, we have $P(a) \\ge P(b)$, and thus we need to check that the numbers are the sides of a triangle.",
    "Hagamos primero un dibujo donde queden reflejados los elementos que intervienen en el problema. Observemos que, como los triángulos son iguales, tenemos una igualdad.",
    `${nossa} ![](attached_image_1.png)`, "B) 37", "", null,
  ]) assert.equal(resolucaoEmPortugues(outra), false, String(outra));
  assert.equal(limparResolucao("Solution: ![](attached_image_1.png) Seja $x$."), "Seja $x$.");
});

test("o servidor só busca figura no nosso armazenamento", () => {
  assert.match(enderecoDaFigura("/data/imagens/eear/2025/eear_2025_q29_fig1.png", ""), /questoes-imagens\/eear\/2025\/eear_2025_q29_fig1\.png$/);
  for (const ruim of ["https://exemplo.test/x.png", "http://169.254.169.254/latest", "/data/imagens/../../segredo", "file:///etc/passwd"]) assert.equal(enderecoDaFigura(ruim, ""), null, ruim);
  assert.equal(enderecoDaFigura(null, "![](https://exemplo.test/x.png)"), null);
  assert.equal(sobreAFigura({ temFigura: false }), "");
  assert.match(sobreAFigura({ temFigura: true }), /NÃO está vendo/);
});

test("tabela em markdown vira tabela e o texto em volta fica", () => {
  const pedacos = separarTabelas("Veja os preços.\n\n| Item | Preço |\n|---|---|\n| Lápis | 2 |\n| Caneta | 3 |\n\nQual é o total?");
  assert.deepEqual(pedacos.map((p) => p.tipo), ["texto", "tabela", "texto"]);
  // Do jeito que a tela faz: primeiro separa as alternativas, que junta as linhas do PDF
  const { corpo } = extrairEnunciadoEAlternativas("Os resultados foram\ntabelados abaixo:\n\n| Modalidade | Alunos |\n| :--- | :--- |\n| Vôlei | 32 |\n| Futebol | 48 |\n\nQual é o\ntotal?\n\n(A) 80\n(B) 16");
  const naTela = separarTabelas(corpo);
  assert.deepEqual(naTela.map((p) => p.tipo), ["texto", "tabela", "texto"]);
  assert.deepEqual(naTela[1].tabela.linhas, [["Vôlei", "32"], ["Futebol", "48"]]);
  assert.match(naTela[0].texto, /foram tabelados/);
  assert.equal(separarTabelas("Calcule $|x| + |y|$ para $x = 1$.").length, 1);
});

test("o atalho do último filtro só leva para dentro do banco", () => {
  assert.deepEqual(lerFiltro('{"nome":"EEAR","href":"/questoes?banca=EEAR"}'), { nome: "EEAR", href: "/questoes?banca=EEAR" });
  for (const ruim of [null, "{", "null", '{"nome":"EEAR","href":"https://exemplo.test"}', '{"nome":"EEAR","href":"javascript:alert(1)"}', '{"nome":"","href":"/questoes?x=1"}']) assert.equal(lerFiltro(ruim), null, String(ruim));
});

test("sem revisão hoje, o painel diz quando volta e de que assunto", () => {
  const p = (area, volta) => ({ area, volta });
  assert.equal(proximaVolta([p("Álgebra", 1), p("Geometria", 1), p("Cálculo", 6)]), "Amanhã voltam 2 questões, de Álgebra e Geometria.");
  assert.equal(proximaVolta([p("Cálculo", 6)]), "Em 6 dias volta 1 questão, de Cálculo.");
  assert.equal(proximaVolta([]), "A próxima volta aparece aqui no dia certo.");
});
