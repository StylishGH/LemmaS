// Junta os lotes e grava frontend/public/figuras/<matéria>.json: código → [largura, altura, descrição, dado, pergunta, resolução, áreas da resolução].
// Uso: node scripts/tools/figuras/monta.mjs [--so-conferir]
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const raiz = path.resolve(import.meta.dirname, "../../.."), lotes = path.join(import.meta.dirname, "lotes");
const materia = {}, saida = {}, vistos = new Set(), sem = new Set();
for (const f of fs.readdirSync(`${raiz}/frontend/public/exemplos`)) for (const c of Object.keys(JSON.parse(fs.readFileSync(`${raiz}/frontend/public/exemplos/${f}`, "utf8")))) materia[c] = f;
for (const f of fs.readdirSync(lotes).sort()) {
  const m = await import(pathToFileURL(path.join(lotes, f)));
  for (const [c, faz] of Object.entries(m.default)) {
    assert.ok(materia[c], `${c} não tem exemplo`);
    assert.ok(!vistos.has(c), `${c} repetido`);
    vistos.add(c);
    const g = faz();
    (saida[materia[c]] ??= {})[c] = [...g.v, g.alt, g.dado, g.pergunta, g.sol, g.fundo];
  }
  Object.keys(m.semFigura ?? {}).forEach((c) => sem.add(c));
}
for (const c of sem) assert.ok(!vistos.has(c), `${c} com e sem figura`);
for (const [f, figuras] of Object.entries(saida)) {
  const texto = JSON.stringify(Object.fromEntries(Object.entries(figuras).sort())) + "\n", destino = `${raiz}/frontend/public/figuras/${f}`;
  if (process.argv.includes("--so-conferir")) assert.equal(fs.readFileSync(destino, "utf8").replace(/\r\n/g, "\n"), texto, `${f} desatualizado: rode monta.mjs`);
  else fs.mkdirSync(path.dirname(destino), { recursive: true }), fs.writeFileSync(destino, texto);
  console.log(f, Object.keys(figuras).length, "figuras", Math.round(texto.length / 1024) + " KB");
}
console.log(sem.size, "exemplos sem figura");
