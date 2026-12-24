import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const ler = (caminho) => readFile(new URL(`../${caminho}`, import.meta.url), "utf8");
const fonte = (await ler("lib/consentimento.ts")).replace('import { useSyncExternalStore } from "react";', "const useSyncExternalStore = () => undefined;");
const { outputText } = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });

const guardados = new Map();
const enviados = [];
globalThis.addEventListener = globalThis.removeEventListener = () => {};
globalThis.localStorage = { getItem: (k) => guardados.get(k) ?? null, setItem: (k, v) => guardados.set(k, v) };
globalThis.sessionStorage = { lemmas_funnel_session: "ses_1", outra: "fica", removeItem(k) { delete this[k]; } };
globalThis.location = { hostname: "www.lemmas.com.br" };
globalThis.document = { cookie: "" };
globalThis.window = { gtag: (...a) => enviados.push(a) };
const { guardarEscolha, lerEscolha, medir } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("sem escolha guardada, vencida ou estragada, a resposta é nenhuma", () => {
  const hoje = Date.parse("2026-12-22");
  assert.equal(lerEscolha(null, hoje), null);
  assert.equal(lerEscolha("{oi", hoje), null);
  assert.equal(lerEscolha('{"escolha":"talvez","data":"2026-12-21"}', hoje), null);
  assert.equal(lerEscolha('{"escolha":"sim","data":"2025-12-01"}', hoje), null);
  assert.equal(lerEscolha('{"escolha":"sim"}', hoje), null);
  assert.equal(lerEscolha('{"escolha":"sim","data":"2026-12-21"}', hoje), "sim");
  assert.equal(lerEscolha('{"escolha":"nao","data":"2026-12-21"}', hoje), "nao");
});

test("evento só sai com o sim, e o não apaga o número da visita", () => {
  medir("teste");
  assert.equal(enviados.length, 0);
  guardarEscolha("sim");
  medir("secao_vista", { secao: "projeto" });
  assert.deepEqual(enviados.at(-1), ["event", "secao_vista", { secao: "projeto" }]);
  guardarEscolha("nao");
  assert.deepEqual(enviados.at(-1), ["consent", "update", { analytics_storage: "denied" }]);
  assert.equal(globalThis.sessionStorage.lemmas_funnel_session, undefined);
  assert.equal(globalThis.sessionStorage.outra, "fica");
  const antes = enviados.length;
  medir("depois");
  assert.equal(enviados.length, antes);
});

test("o contador da Vercel também espera o sim", async () => {
  assert.doesNotMatch(await ler("app/layout.tsx"), /@vercel\/analytics/);
  const contador = await ler("components/ContadorVercel.tsx");
  assert.match(contador, /useEscolha\(\) === "sim" \? <Analytics beforeSend/);
  assert.match(contador, /disseSim\(\)/);
});

test("o endereço enviado nunca leva busca nem #", async () => {
  const medicao = await ler("components/Medicao.tsx");
  assert.match(medicao, /send_page_view: false/);
  assert.match(medicao, /page_location: semDetalhes\(location\.href\)/);
  assert.equal(medicao.match(/location\.href/g).length, medicao.match(/semDetalhes\(location\.href\)/g).length);
  const corpo = /function semDetalhes[\s\S]*?\n}/.exec(medicao)[0].replace("endereco: string", "endereco");
  const semDetalhes = new Function(`${corpo}; return semDetalhes`)();
  assert.equal(semDetalhes("https://lemmas.com.br/login?tab=signup&code=abc#access_token=xyz"), "https://lemmas.com.br/login");
  assert.equal(semDetalhes("https://lemmas.com.br/landing?utm_source=insta&busca=maria"), "https://lemmas.com.br/landing?utm_source=insta");
  assert.match(medicao, /ad_storage: "denied"/);
});
