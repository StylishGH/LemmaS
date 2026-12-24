// Desenho em perspectiva (projeção ortogonal) para os exemplos de geometria espacial.
// Tudo é dado em coordenadas 3D; linha escondida sai tracejada sozinha.
import { quadro } from "./desenho.mjs";

const G = Math.PI / 180;
export const soma = (a, b) => a.map((x, i) => x + b[i]);
export const dif = (a, b) => a.map((x, i) => x - b[i]);
export const mul = (a, k) => a.map((x) => x * k);
export const esc = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
export const vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mod = (a) => Math.sqrt(esc(a, a));
export const uni = (a) => mul(a, 1 / mod(a));
export const d3 = (a, b) => mod(dif(a, b));
export const entre = (a, b, t = 0.5) => a.map((x, i) => x + (b[i] - x) * t);
export const media = (ps) => mul(ps.reduce(soma), 1 / ps.length);
export const area3 = (a, b, c) => mod(vet(dif(b, a), dif(c, a))) / 2;
/** Distância do ponto ao plano ABC e o pé da perpendicular. */
export const peNoPlano = (p, a, b, c) => { const n = uni(vet(dif(b, a), dif(c, a))); return dif(p, mul(n, esc(dif(p, a), n))); };
/** Integral por Simpson, para conferir volume e área. */
export const integral = (g, a, b, n = 2000) => { const h = (b - a) / n; let t = g(a) + g(b); for (let i = 1; i < n; i++) t += g(a + i * h) * (i % 2 ? 4 : 2); return (t * h) / 3; };

/** Faces do poliedro convexo: vértices em ordem e normal para fora. */
export function faces(V) {
  const c = media(V), F = [], feitas = new Set();
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) for (let k = j + 1; k < V.length; k++) {
    let n = vet(dif(V[j], V[i]), dif(V[k], V[i]));
    if (mod(n) < 1e-9) continue;
    n = uni(n);
    if (esc(n, dif(c, V[i])) > 0) n = mul(n, -1);
    const s = V.map((v) => esc(n, dif(v, V[i])));
    if (s.some((x) => x > 1e-6)) continue;
    const v = s.flatMap((x, t) => (x > -1e-6 ? [t] : [])), nome = v.join();
    if (feitas.has(nome)) continue;
    feitas.add(nome);
    const m = media(v.map((t) => V[t])), e = uni(dif(V[v[0]], m)), f = vet(n, e);
    F.push({ n, v: v.sort((a, b) => Math.atan2(esc(dif(V[a], m), f), esc(dif(V[a], m), e)) - Math.atan2(esc(dif(V[b], m), f), esc(dif(V[b], m), e))) });
  }
  return F;
}
export const arestas = (F) => { const A = new Map(); for (const f of F) f.v.forEach((a, i) => { const b = f.v[(i + 1) % f.v.length], k = a < b ? `${a},${b}` : `${b},${a}`; A.set(k, [...(A.get(k) ?? []), f]); }); return A; };
export const areaFace = (V, f) => f.v.slice(1, -1).reduce((t, a, i) => t + area3(V[f.v[0]], V[a], V[f.v[i + 2]]), 0);
export const volume = (V) => faces(V).reduce((t, f) => t + (areaFace(V, f) * esc(f.n, dif(V[f.v[0]], media(V)))) / 3, 0);
export const superficie = (V) => faces(V).reduce((t, f) => t + areaFace(V, f), 0);
export const caixa = (a, b, c) => [0, c].flatMap((z) => [[0, 0, z], [a, 0, z], [a, b, z], [0, b, z]]);
export const poligono = (n, r, z = 0, giro = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos((giro + (360 * i) / n) * G), r * Math.sin((giro + (360 * i) / n) * G), z]);

/** faz(s) desenha e devolve a descrição. Roda duas vezes: a primeira só mede o espaço que o desenho ocupa. */
export function cena({ az = -90, el = 20, alto = 300, borda = 34, l = 360 }, faz) {
  const olho = [Math.cos(el * G) * Math.cos(az * G), Math.cos(el * G) * Math.sin(az * G), Math.sin(el * G)];
  const dir = [-Math.sin(az * G), Math.cos(az * G), 0], cima = vet(olho, dir), P = (p) => [esc(p, dir), esc(p, cima)];
  const monta = (q) => {
    const s = {
      olho, dir, cima, P,
      seg: (a, b, c, e) => q.linha([P(a), P(b)], c, e),
      linha: (ps, c, e) => q.linha(ps.map(P), c, e),
      regiao: (ps, c) => q.regiao(ps.map(P), c),
      ponto: (p, c) => q.ponto(P(p), c),
      txt: (p, ...r) => q.txt(P(p), ...r),
      cota: (a, b, t, dentro, ...r) => q.cota(P(a), P(b), t, P(dentro), ...r),
      reto: (a, v, b, c = "dado", t = 0.5) => { const u = mul(uni(dif(a, v)), t), w = mul(uni(dif(b, v)), t); q.linha([soma(v, u), soma(soma(v, u), w), soma(v, w)].map(P), c, "fino"); },
      ang: (a, v, b, t, c = "dado", r = 1, folga = 1.35) => {
        const u = uni(dif(a, v)), w0 = dif(b, v), w = uni(dif(w0, mul(u, esc(w0, u)))), A = Math.acos(esc(uni(w0), u)), em = (x, k) => soma(v, soma(mul(u, k * Math.cos(x)), mul(w, k * Math.sin(x))));
        q.linha(Array.from({ length: 21 }, (_, i) => P(em((A * i) / 20, r))), c, "fino");
        if (t) q.txt(P(em(A / 2, r * folga)), t, "m", c);
      },
      poliedro: (V, c = "dado", estilo = "", tras = true) => { for (const [k, fs] of arestas(faces(V))) { const [a, b] = k.split(",").map((i) => V[i]), ve = fs.some((f) => esc(f.n, olho) > 1e-9); if (ve || tras) s.seg(a, b, c, ve ? estilo : `${estilo} tracejo fino`); } },
      /** Circunferência de centro o no plano dos vetores unitários u e v. */
      circulo: (o, r, u = [1, 0, 0], v = [0, 1, 0], c = "dado", estilo = "", t0 = 0, t1 = 360) => q.linha(Array.from({ length: 73 }, (_, i) => { const t = (t0 + ((t1 - t0) * i) / 72) * G; return P(soma(o, soma(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t))))); }), c, estilo),
      /** Círculo horizontal com a parte de trás tracejada. `limite` é o cosseno a partir do qual a borda aparece. */
      anel: (z, r, c = "dado", estilo = "", limite = 0, o = [0, 0]) => { const a = Math.acos(Math.max(-1, Math.min(1, limite))) / G, C = [...o, z]; if (a > 0.01) s.circulo(C, r, undefined, undefined, c, estilo, az - a, az + a); if (a < 179.9) s.circulo(C, r, undefined, undefined, c, `${estilo} tracejo fino`, az + a, az + 360 - a); },
      /** Sólido de revolução em torno do eixo z, de raio r(z): contorno e as duas bases. */
      revol: (r, z0, z1, c = "dado", estilo = "", fechado = true) => {
        const h = (z1 - z0) * 1e-5, der = (z) => { const a = Math.max(z0, z - h), b = Math.min(z1, z + h); return (r(b) - r(a)) / (b - a); }, lim = (z) => der(z) * Math.tan(el * G), N = 160;
        let vez = [];
        const larga = () => { if (vez.length > 1) for (const lado of [-1, 1]) q.linha(vez.map((z) => { const t = az * G + lado * Math.acos(Math.max(-1, Math.min(1, lim(z)))); return P([r(z) * Math.cos(t), r(z) * Math.sin(t), z]); }), c, estilo); vez = []; };
        const corta = (bom, ruim) => { for (let i = 0; i < 50; i++) { const m = (bom + ruim) / 2; if (Math.abs(lim(m)) <= 1) bom = m; else ruim = m; } return bom; };
        for (let i = 0; i <= N; i++) { const z = z0 + ((z1 - z0) * i) / N, ant = z0 + ((z1 - z0) * (i - 1)) / N, ok = Math.abs(lim(z)) <= 1; if (ok) { if (!vez.length && i) vez.push(corta(z, ant)); vez.push(z); } else if (vez.length) { vez.push(corta(ant, z)); larga(); } }
        larga();
        if (fechado) { if (r(z0) > 1e-6) s.anel(z0, r(z0), c, estilo, lim(z0)); if (r(z1) > 1e-6) s.circulo([0, 0, z1], r(z1), undefined, undefined, c, estilo); }
      },
      esfera: (o, r, c = "dado", estilo = "") => { s.circulo(o, r, dir, cima, c, estilo); s.anel(o[2], r, c, `${estilo} fino`, 0, o.slice(0, 2)); },
      /** Toro de eixo z: as duas paralelas ao círculo central, à distância r na folha. */
      toro: (R, r, c = "dado", estilo = "") => { const b = Math.sin(el * G); for (const sinal of [1, -1]) q.linha(Array.from({ length: 121 }, (_, i) => { const t = 3 * i * G, n = [b * Math.cos(t), Math.sin(t)], m = Math.hypot(...n); return [R * Math.cos(t) + (sinal * r * n[0]) / m, R * b * Math.sin(t) + (sinal * r * n[1]) / m]; }), c, estilo); },
      pronta: undefined,
    };
    return s;
  };
  const vistos = [], guarda = (ps) => vistos.push(...ps), nada = () => {};
  faz(monta({ linha: guarda, regiao: guarda, ponto: (p) => guarda([p]), txt: nada, cota: nada }));
  const xs = vistos.map((p) => p[0]), ys = vistos.map((p) => p[1]);
  const q = quadro([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], { alto, borda, l });
  return q.pronta(faz(monta(q)));
}
