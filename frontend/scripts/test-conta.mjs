// Erros achados nos testes de conta de 22/12: objetivo do cadastro que virava outro e CPF repetido sem aviso.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const ler = (caminho) => readFile(new URL(`../${caminho}`, import.meta.url), "utf8");
const carregar = async (caminho) => {
  const js = ts.transpileModule(await ler(caminho), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
};
const { inferirMotivacoes, lerMotivos, materiasDaConta, objetivoAtual, provasDaConta } = await carregar("lib/objetivos.ts");
const { cpfRepetido } = await carregar("lib/validation.ts");
const { destinoSeguro } = await carregar("lib/destino.ts");
const motor = await ler("lib/pedagogical-engine.ts");
const onboarding = await ler("app/(public)/onboarding/page.tsx");
const trilhas = [...motor.slice(motor.indexOf("export const TRILHAS_MOTIVACOES"), motor.indexOf("];", motor.indexOf("export const TRILHAS_MOTIVACOES"))).matchAll(/id: "(\w+)"/g)].map((m) => m[1]);

const cadastro = (categoria, detalhes = {}) => JSON.stringify({ objetivo_categoria: categoria, detalhes_objetivo: detalhes });

test("cada resposta do cadastro cai num objetivo que o perfil conhece", () => {
  const categorias = [...onboarding.matchAll(/\{ id: "(\w+)", nome: "/g)].map((m) => m[1]);
  const segmentos = [...onboarding.match(/SEGMENTOS_PROFISSIONAL = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(categorias, ["militar", "publico", "vestibular", "faculdade", "professor", "profissional"]);
  for (const c of categorias) for (const segmento of segmentos) {
    const [id] = inferirMotivacoes("", [], cadastro(c, { profissional: { segmento } }));
    assert.ok(trilhas.includes(id), `${c} / ${segmento} virou ${id}`);
  }
  assert.deepEqual(inferirMotivacoes("EFOMM, ESA", [], cadastro("militar")), ["concursos_militares"]);
  assert.deepEqual(inferirMotivacoes("Concursos públicos", [], cadastro("publico")), ["concursos_publicos"]);
  assert.deepEqual(inferirMotivacoes("Ciência de Dados / IA", [], cadastro("profissional", { profissional: { segmento: "Ciência de Dados / IA" } })), ["data_science_ml"]);
});

test("nome antigo gravado na conta volta como o atual, e o texto solto não casa pedaço de palavra", () => {
  assert.equal(objetivoAtual("militares_altodesempenho"), "concursos_militares");
  assert.equal(objetivoAtual(null), null);
  assert.deepEqual(inferirMotivacoes("", ["militares_altodesempenho", "concursos_militares"]), ["concursos_militares"]);
  assert.deepEqual(inferirMotivacoes("ESA", []), ["concursos_militares"]);
  assert.deepEqual(inferirMotivacoes("primeiro semestre, capital", []), ["fundamentos_logica_intuicao"]);
  assert.deepEqual(inferirMotivacoes("", []), []);
});

test("provas do cadastro aparecem marcadas no perfil até a pessoa salvar outras", () => {
  const nomes = [...motor.slice(motor.indexOf("export const BANCAS_EXAMES_CATALOGO")).matchAll(/label: "([^"]+)", tipo: "banca", disponivel: true/g)].map((m) => m[1]);
  const militares = [...onboarding.match(/CONCURSOS_MILITARES = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const vestibulares = [...onboarding.match(/FOCOS_VESTIBULAR = \[([^\]]*)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const provas = provasDaConta(cadastro("militar", { concursos_militares: militares }));
  assert.equal(provas.length, militares.length - 1); // só "Outros" fica de fora
  for (const p of [...provas, ...provasDaConta(cadastro("vestibular", { vestibular: { focos: vestibulares } }))]) assert.ok(nomes.includes(p), p);
  assert.deepEqual(provasDaConta({ concursos_selecionados: [], detalhes_objetivo: { concursos_militares: ["ESA"] } }), []);
  for (const ruim of [null, "", "{", "[]", "3"]) assert.deepEqual([lerMotivos(ruim), provasDaConta(ruim)], [{}, []]);
});

test("curso superior abre com as questões da faculdade, e a matéria marcada no cadastro vale até salvar o perfil", async () => {
  const { obterFiltrosApiPerfil, calcularRecomendacoesConceituais, TRILHAS_CONCEITUAIS_CATALOGO } = await carregar("lib/pedagogical-engine.ts");
  const doCadastro = [...onboarding.match(/MATERIAS_FACULDADE = \[([^\]]*)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const conta = (materias) => cadastro("faculdade", { faculdade: { materias } });
  const plano = (materias, extra) => obterFiltrosApiPerfil({ objetivoPrincipal: inferirMotivacoes("", [], conta(materias))[0], conteudosSelecionados: materiasDaConta(conta(materias)), ...extra });

  // Toda matéria do cadastro tem de existir no perfil, com questão, senão ela sumiria calada
  assert.equal(materiasDaConta(conta(doCadastro)).length, doCadastro.length);
  for (const nome of materiasDaConta(conta(doCadastro))) assert.ok(TRILHAS_CONCEITUAIS_CATALOGO.find((c) => c.label === nome)?.disponivel, nome);

  assert.deepEqual(plano([]), { materia: ["Cálculo", "Cálculo 3", "Álgebra Linear", "Álgebra Linear I"], categoria_banca: "Vestibular & Superior", origemDescricao: "Curso superior" });
  assert.deepEqual(plano(["Cálculo"]), { materia: ["Cálculo"], categoria_banca: "Vestibular & Superior", origemDescricao: "Cálculo" });
  assert.deepEqual(plano(["Álgebra Linear"]), { materia: ["Álgebra Linear", "Álgebra Linear I"], categoria_banca: "Vestibular & Superior", origemDescricao: "Álgebra Linear" });
  // Prova marcada no perfil manda mais que a categoria, e matéria da escola não pode puxar só vestibular
  assert.equal(plano(["Cálculo"], { concursosSelecionados: ["ITA (Engenharia Aeronáutica)"] }).categoria_banca, undefined);
  assert.equal(plano([], { conteudosSelecionados: ["Cálculo 3", "Geometria Plana"] }).categoria_banca, undefined);
  assert.equal(plano(["Cálculo"], { objetivoPrincipal: "concursos_militares" }).categoria_banca, undefined);

  assert.deepEqual(materiasDaConta({ conteudos_selecionados: [], detalhes_objetivo: { faculdade: { materias: ["Cálculo"] } } }), []);
  assert.deepEqual(materiasDaConta({ conceitos_selecionados: ["Álgebra"] }), ["Álgebra"]);
  for (const ruim of [null, "", "{", cadastro("militar")]) assert.deepEqual(materiasDaConta(ruim), []);

  const comeco = calcularRecomendacoesConceituais({ objetivoPrincipal: "ensino_superior" }).filter((r) => r.categoria === "prioritaria").map((r) => r.topicId);
  assert.deepEqual(comeco.sort(), ["algebra_linear", "calculo", "calculo_3"]);
  assert.deepEqual(inferirMotivacoes("Licenciatura em Matemática", []), ["superior_docencia"]);
  assert.deepEqual(inferirMotivacoes("Ensino Superior", []), ["ensino_superior"]);
});

test("CPF repetido é reconhecido, outros conflitos não", () => {
  assert.equal(cpfRepetido({ code: "23505", message: 'duplicate key value violates unique constraint "usuarios_cpf_key"' }), true);
  assert.equal(cpfRepetido({ code: "23505", message: 'duplicate key value violates unique constraint "usuarios_email_key"' }), false);
  assert.equal(cpfRepetido({ code: "42501", message: "cpf" }), false);
  assert.equal(cpfRepetido(null), false);
});

test("depois de entrar a pessoa volta para a página onde estava, e só dentro do site", () => {
  for (const bom of ["/resolver?id=80", "/resolver?session=simulado&total=5", "/perfil#apelido-comunidade"]) assert.equal(destinoSeguro(bom), bom);
  for (const ruim of [null, "", "https://mal.example", "//mal.example", "/\\mal.example", "/\t/mal.example", "/.//mal.example", "javascript:alert(1)", "/login?tab=signin", "/auth/callback"])
    assert.equal(destinoSeguro(ruim), null, String(ruim));
});

test("resposta recusada pelo servidor aparece para o aluno", async () => {
  const tela = await ler("app/(app)/resolver/page.tsx");
  assert.equal([...tela.matchAll(/avisarEnvio\(currentIndex, (?:SEM_GUARDAR|")/g)].length, 3); // conferir, discursiva e resolução aberta
  assert.match(tela, /res\.status === 401\) \{\s*setShowAuthModal\(true\)/);
  assert.match(tela, /setSubmitResults\(fallbackResults\);\s*setProvaNaoSalva\(true\)/);
});

test("explicação que falha não vira caixa vazia e pode ser pedida de novo", async () => {
  const tela = await ler("app/(app)/resolver/page.tsx");
  assert.match(tela, /if \(!res\.ok \|\| !data\?\.diagnostico\) throw/);
  assert.equal([...tela.matchAll(/setResolucoesIa\(/g)].length, 1);
});

test("o código interno da leitura da IA vira frase para o aluno", async () => {
  const { tituloDaLeitura } = await carregar("components/atlas/resolver/tipos.ts");
  const rota = await ler("app/api/ai/solve/route.ts");
  const codigos = [...rota.slice(rota.indexOf("CLASSIFICAÇÃO DO STATUS"), rota.indexOf("ALTERNATIVA IDENTIFICADA")).matchAll(/- "(\w+)"/g)].map((m) => m[1]);
  assert.equal(codigos.length, 6);
  for (const c of codigos) assert.notEqual(tituloDaLeitura(c), tituloDaLeitura("codigo_novo"), c);
  for (const c of [...codigos, "codigo_novo", undefined]) assert.doesNotMatch(tituloDaLeitura(c), /_/);
  assert.match(tituloDaLeitura("incompleto", true), /Confira/);
  assert.doesNotMatch(await ler("app/(app)/resolver/page.tsx"), /titulo=\{[\w.]*status_resolucao\}/);
});

test("montar simulado não pede coluna que não existe nem entrega o gabarito", async () => {
  const rota = await ler("app/api/simulados/criar/route.ts");
  const pedidos = [...rota.matchAll(/\.select\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(pedidos)], ["id, banca"]);
});

test("o apelido guardado no aparelho só vale para a conta dona dele", async () => {
  const fonte = await ler("lib/use-apelido.ts");
  const js = ts.transpileModule(fonte.slice(fonte.indexOf("/** O apelido guardado"), fonte.indexOf("export function guardarApelido")) + fonte.match(/export const comoChamar.*/)[0], { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const { apelidoDe, comoChamar } = await import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
  const guardado = JSON.stringify({ de: "a@teste.local", alias: "Aspirante_2027" });
  assert.equal(apelidoDe(guardado, "a@teste.local"), "Aspirante_2027");
  for (const [valor, conta] of [[guardado, "b@teste.local"], [guardado, ""], [null, "a@teste.local"], ["{quebrado", "a@teste.local"], ['{"de":"a@teste.local","alias":""}', "a@teste.local"]])
    assert.equal(apelidoDe(valor, conta), null);
  assert.equal(comoChamar("Aspirante_2027", "Ana Maria"), "Aspirante_2027");
  assert.equal(comoChamar(null, "  Ana Maria"), "Ana");
  assert.equal(comoChamar(null, ""), "Perfil");
  // Computador de escola: ao sair, o apelido também sai
  assert.match(await ler("lib/use-user.tsx"), /for \(const chave of \[[^\]]*"lemmas_apelido"/);
});

test("os símbolos prontos cabem no círculo e têm nome próprio", async () => {
  const { SIMBOLOS } = await carregar("components/atlas/perfil/desenhos.ts");
  assert.equal(new Set(SIMBOLOS.map((x) => x.id)).size, SIMBOLOS.length);
  assert.equal(new Set(SIMBOLOS.map((x) => x.nome)).size, SIMBOLOS.length);
  for (const x of SIMBOLOS) for (const [a, b] of [...x.linhas.flat(), ...x.pontos, x.destaque]) assert.ok(Math.hypot(a - 50, b - 50) <= 42, `${x.id}: ${a}, ${b}`);
});
