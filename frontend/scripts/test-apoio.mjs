import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const fonte = await readFile(new URL("../lib/apoio.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(fonte, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } });
const { APOIO_URL, linkDeApoio } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("o link de apoio só aparece com endereço https completo", () => {
  assert.equal(linkDeApoio("https://ko-fi.com/exemplo"), "https://ko-fi.com/exemplo");
  for (const ruim of ["", "ko-fi.com/exemplo", "http://ko-fi.com/exemplo", "javascript:alert(1)", "https://"]) assert.equal(linkDeApoio(ruim), null);
});

test("o endereço gravado está vazio ou é válido", () => {
  assert.ok(APOIO_URL === "" || linkDeApoio(APOIO_URL));
});
