// Entrega do simulado: o que não gravou precisa aparecer na tela, e tentar de novo não pode contar duas vezes.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const ler = (arquivo) => readFile(new URL(`../${arquivo}`, import.meta.url), "utf8");
const url = (fonte) => `data:text/javascript;base64,${Buffer.from(ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText).toString("base64")}`;

let rota = await ler("app/api/simulados/enviar/route.ts");
const trocas = {
  "next/server": "export const NextResponse = { json: (corpo, i) => ({ corpo, status: i?.status ?? 200 }) };",
  "@/lib/gabarito": await ler("lib/gabarito.ts"),
  "@/lib/sm2": await ler("lib/sm2.ts"),
  "@/lib/attempt-owner": "export const resolveAttemptOwner = async () => ({ ok: true, alunoId: 7, userId: 'dono' });",
  "@/lib/supabase-server": "export const createClient = async () => globalThis.bancoFalso;",
};
for (const [de, fonte] of Object.entries(trocas)) rota = rota.replaceAll(JSON.stringify(de), JSON.stringify(url(fonte)));
const { POST } = await import(url(rota));

const PROVA = "0f0f0f0f-1111-4222-8333-444444444444";
const QUESTOES = [
  { id: 1, gabarito: "A", tipo: "objetiva" },
  { id: 2, gabarito: "B", tipo: "objetiva" },
  { id: 3, gabarito: "ANULADA", tipo: "objetiva" },
  { id: 4, gabarito: "Sem Gabarito Oficial", tipo: "objetiva" },
  { id: 5, gabarito: "C", tipo: "objetiva" },
];

/** Banco de mentira: guarda o que foi gravado e falha nas tabelas pedidas. */
function banco(falha = []) {
  const gravado = { tentativas: [], revisao_espacada: [], simulados: [] };
  const from = (tabela) => {
    let acao = "ler";
    let dados;
    const filtros = {};
    const fim = () => {
      const error = acao !== "ler" && falha.includes(tabela) ? { message: `falhou ${tabela}` } : null;
      if (error) return { data: null, error };
      if (acao === "insert" || acao === "upsert") gravado[tabela].push(...[dados].flat());
      if (tabela === "questoes") return { data: QUESTOES, error };
      if (tabela === "tentativas" && acao === "ler") return { data: gravado.tentativas.filter((t) => t.anotacoes.startsWith(filtros.like.slice(0, -1))), error };
      if (tabela === "simulados" && acao === "update") return { data: gravado.simulados.length ? [{ id: PROVA }] : [], error };
      return { data: [], error };
    };
    const q = { then: (ok, ruim) => Promise.resolve(fim()).then(ok, ruim) };
    for (const m of ["select", "in", "eq", "limit"]) q[m] = () => q;
    q.like = (_, v) => ((filtros.like = v), q);
    for (const m of ["insert", "update", "upsert"]) q[m] = (d) => ((acao = m), (dados = d), q);
    return q;
  };
  return { gravado, from };
}
const entregar = async (b, extra = {}) => {
  globalThis.bancoFalso = b;
  const pedido = { simuladoId: PROVA, questionIds: [1, 2, 3, 4, 5], respostasDoUsuario: { 1: "A", 2: "C", 4: "D" }, tempoGastoSegundos: 60, ...extra };
  return (await POST({ json: async () => pedido })).corpo;
};

test("anulada e sem gabarito ficam fora da conta, respondidas ou não", async () => {
  const b = banco();
  const { salvo, resultado } = await entregar(b);
  assert.equal(salvo, true);
  assert.deepEqual([resultado.acertos, resultado.erros, resultado.emBranco, resultado.foraDaConta, resultado.taxaAcerto], [1, 1, 1, 2, 33]);
  assert.deepEqual(b.gravado.tentativas.map((t) => t.questao_id), [1, 2, 5]);
  assert.deepEqual(b.gravado.revisao_espacada.map((r) => r.item_id), [1, 2]);
});

test("se o banco recusa, a correção sai mas avisa que não salvou", async () => {
  for (const tabela of ["tentativas", "simulados"]) {
    const { salvo, resultado } = await entregar(banco([tabela]));
    assert.equal(salvo, false, tabela);
    assert.equal(resultado.acertos, 1);
  }
  const semRespostas = banco(["tentativas"]);
  await entregar(semRespostas);
  assert.equal(semRespostas.gravado.revisao_espacada.length, 0, "a agenda não anda sem as respostas");
});

test("salvar de novo completa o que faltou sem repetir resposta", async () => {
  const falhas = ["simulados"];
  const b = banco(falhas);
  assert.equal((await entregar(b)).salvo, false);
  falhas.length = 0;
  assert.equal((await entregar(b)).salvo, true);
  assert.equal(b.gravado.tentativas.length, 3);
  assert.equal(b.gravado.revisao_espacada.length, 2);
  assert.equal(b.gravado.simulados.length, 1);
});

test("identificador estranho não entra na busca", async () => {
  const b = banco();
  await entregar(b, { simuladoId: "%" });
  assert.ok(b.gravado.tentativas.every((t) => t.anotacoes.startsWith("Simulado Cronometrado")));
});

test("a tela trava a segunda entrega e segue a hora do fim da prova", async () => {
  const tela = await ler("app/(app)/resolver/page.tsx");
  assert.match(tela, /if \(entregando\.current\) return;\s+entregando\.current = true;/);
  assert.match(tela, /Math\.ceil\(\(fim - Date\.now\(\)\) \/ 1000\)/);
  assert.doesNotMatch(tela, /const next = \[\.\.\.prev\]/);
});
