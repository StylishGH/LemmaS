// Em 22/12 a explicação falhou em 5 de 6 questões no site: cada modelo era cortado antes de terminar o texto.
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const ler = (caminho) => readFile(new URL(`../${caminho}`, import.meta.url), "utf8");
const carregar = async (caminho) => {
  const js = ts.transpileModule(await ler(caminho), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
};
const { generateGeminiContent } = await carregar("lib/gemini.ts");
const { generateNvidiaContent } = await carregar("lib/nvidia.ts");

const fetchDeVerdade = globalThis.fetch;
process.env.GEMINI_API_KEY = "teste";
process.env.NVIDIA_API_KEY = "teste";
test.after(() => {
  globalThis.fetch = fetchDeVerdade;
});

/** Responde depois de `ms`, ou desiste quando o corte chega antes. */
const demora = (ms, resposta) => (_url, { signal }) =>
  new Promise((ok, erro) => {
    const t = setTimeout(() => ok(resposta()), ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      erro(signal.reason);
    });
  });
const doGemini = () => Response.json({ candidates: [{ content: { parts: [{ text: "explicação" }] } }] });
const modeloDe = (url) => String(url).match(/models\/([^:]+):/)[1];

test("com prazo, uma resposta de 6 s não é cortada", async () => {
  globalThis.fetch = demora(6000, doGemini);
  const r = await generateGeminiContent({ prompt: "x", prazoMs: 22000 });
  assert.equal(r.model, "gemini-flash-lite-latest");
});

test("se o primeiro modelo trava, o segundo ainda tem tempo e o prazo total vale", async () => {
  const pedidos = [];
  globalThis.fetch = (url, opcoes) => {
    pedidos.push(modeloDe(url));
    return pedidos.length === 1 ? demora(60000, doGemini)(url, opcoes) : demora(100, doGemini)(url, opcoes);
  };
  const t = Date.now();
  const r = await generateGeminiContent({ prompt: "x", prazoMs: 1000 });
  assert.equal(r.model, pedidos[1]);
  assert.ok(Date.now() - t < 1000);
});

test("questão sem gabarito começa pelo modelo que pensa, com espaço para o raciocínio", async () => {
  const pedidos = [];
  globalThis.fetch = async (url, opcoes) => {
    pedidos.push([modeloDe(url), JSON.parse(opcoes.body).generationConfig]);
    return pedidos.length === 1 ? new Response("{}", { status: 429 }) : doGemini();
  };
  const r = await generateGeminiContent({ prompt: "x", prazoMs: 5000, maxTokens: 3072, pensar: true });
  assert.deepEqual(pedidos.map(([m]) => m), ["gemini-3-flash-preview", "gemini-flash-lite-latest"]);
  assert.deepEqual(pedidos[0][1].thinkingConfig, { thinkingLevel: "low" });
  assert.ok(pedidos[0][1].maxOutputTokens > 9000);
  assert.deepEqual(pedidos[1][1].thinkingConfig, { thinkingLevel: "low" });
  assert.equal(r.model, "gemini-flash-lite-latest");
});

test("quando todos falham, o erro diz o motivo de cada modelo", async () => {
  globalThis.fetch = async (url) => new Response("{}", { status: modeloDe(url).includes("lite") ? 429 : 503 });
  await assert.rejects(generateGeminiContent({ prompt: "x", prazoMs: 5000 }), (e) => (e.message.match(/HTTP (429|503)/g) || []).length === 3);
});

test("a reserva respeita o prazo total somando os modelos", async () => {
  globalThis.fetch = demora(60000, () => Response.json({}));
  const t = Date.now();
  await assert.rejects(generateNvidiaContent({ prompt: "x", prazoMs: 1500 }));
  assert.ok(Date.now() - t < 2500);
});

test("explicação e comparação usam o prazo longo, dentro do limite da rota", async () => {
  const solve = await ler("app/api/ai/solve/route.ts");
  assert.match(solve, /PRAZO_DA_ROTA_MS = 28000/);
  assert.match(solve, /PRAZO_COM_CALMA_MS = 50000/);
  assert.match(solve, /maxDuration = 60/);
  assert.equal([...solve.matchAll(/prazoMs:/g)].length, 2);
  assert.match(await ler("app/api/ai/compare/route.ts"), /prazoMs: Math\.max\(2000, remainingMs\(\) - 500\)/);
});
