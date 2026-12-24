// Monta as figuras, confere medidas e procura texto cortado ou em cima de linha.
// Uso: node scripts/tools/figuras/confere.mjs lote.mjs [pasta-das-fotos]   (precisa do Chrome)
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";
const frente = path.resolve(import.meta.dirname, "../../../frontend");
const pp = createRequire(pathToFileURL(frente + "/x.js"))("puppeteer-core");
const [lote, fotos] = process.argv.slice(2);
const feitas = {}, erros = [];
for (const [c, faz] of Object.entries((await import(pathToFileURL(path.resolve(lote)))).default)) try { feitas[c] = faz(); } catch (e) { erros.push(`${c} ${e.message}`); }
const fonte = (f) => `data:font/woff2;base64,${fs.readFileSync(`${frente}/node_modules/katex/dist/fonts/${f}.woff2`).toString("base64")}`;
const css = `@font-face{font-family:KaTeX_Math;src:url(${fonte("KaTeX_Math-Italic")})}@font-face{font-family:KaTeX_Main;src:url(${fonte("KaTeX_Main-Regular")})}:root{--folha:#fff;--tinta:#0b0e13;--apoio:#4e5764;--traco:#f5320a;--traco-texto:#c22200;--agua:#1d53d8;--agua-fundo:#dbe6fd}html{background:#fff}body{margin:0;font:13px sans-serif}main{display:grid;grid-template-columns:repeat(4,360px);gap:14px;padding:10px}` + fs.readFileSync(`${frente}/components/atlas/figura-lema.module.css`, "utf8").replace(/:global\(([^)]+)\)/g, "$1");
const nav = await pp.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const p = await nav.newPage();
const svg = (f, sol) => `<svg class="figura" viewBox="0 0 ${f.v.join(" ")}" width="360">${sol ? f.fundo : ""}${f.dado}${sol ? f.sol : f.pergunta}</svg>`;
const cs = Object.keys(feitas);
for (let i = 0; i < Math.max(1, cs.length); i += 8) {
  const vez = cs.slice(i, i + 8);
  await p.setViewport({ width: 1520, height: 900 });
  await p.setContent(`<style>${css}</style><main>${vez.map((c) => [0, 1].map((s) => `<div data-c="${c} ${s ? "resolução" : "enunciado"}">${c} ${s ? "resolução" : "enunciado"}${svg(feitas[c], s)}</div>`).join("")).join("")}</main>`);
  await p.evaluate(() => document.fonts.ready);
  erros.push(...await p.evaluate(() => {
    const o = [];
    for (const d of document.querySelectorAll("[data-c]")) {
      const s = d.querySelector("svg"), q = s.getBoundingClientRect(), T = [...s.querySelectorAll("text")].map((x) => [x.textContent, x.getBoundingClientRect()]);
      const riscos = [...s.querySelectorAll("polyline,polygon:not(.area),circle:not(.area),path")].map((e) => { const L = e.getTotalLength(), pts = []; for (let i = 0; i <= L; i += 2) { const z = e.getPointAtLength(i); pts.push([q.left + (z.x * q.width) / s.viewBox.baseVal.width, q.top + (z.y * q.height) / s.viewBox.baseVal.height]); } if (pts.some(([x, y]) => x < q.left - 1 || x > q.right + 1 || y < q.top - 1 || y > q.bottom + 1)) o.push(`${d.dataset.c}: desenho sai do quadro`); return pts; });
      T.forEach(([t, r], i) => {
        const m = { l: r.left - 1, r: r.right + 1, t: r.top + 5, b: r.bottom - 6 };
        if (r.left < q.left || r.right > q.right || m.t < q.top || r.bottom - 3 > q.bottom) o.push(`${d.dataset.c}: "${t}" cortado`);
        T.slice(i + 1).forEach(([u, k]) => { if (m.l < k.right - 1 && k.left + 1 < m.r && m.t < k.bottom - 7 && k.top + 6 < m.b) o.push(`${d.dataset.c}: "${t}" em cima de "${u}"`); });
        if (riscos.some((P) => P.some(([x, y]) => x > m.l && x < m.r && y > m.t && y < m.b))) o.push(`${d.dataset.c}: linha passa em "${t}"`);
      });
    }
    return o;
  }));
  if (fotos) { fs.mkdirSync(fotos, { recursive: true }); await p.screenshot({ path: `${fotos}/folha-${String(i / 8 + 1).padStart(2, "0")}.png`, fullPage: true }); }
}
await nav.close();
console.log(erros.join("\n"));
console.log(`${cs.length} figuras, ${erros.length} avisos`);
process.exit(erros.length ? 1 : 0);
