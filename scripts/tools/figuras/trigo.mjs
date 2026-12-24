// Peças para os exemplos de trigonometria: ciclo trigonométrico, gráfico, seta e triângulo com nomes.
import { quadro, polar, dist, meio, menos, vezes, mais } from "./desenho.mjs";

export const G = Math.PI / 180, PI = Math.PI;
export const O = [0, 0], U = [1, 0], P = (graus) => polar(O, 1, graus);
export const sen = (x) => Math.sin(x * G), cos = (x) => Math.cos(x * G), tg = (x) => Math.tan(x * G);
/** Em que lado do ponto escrever, para o texto ficar do lado de fora na direção (dx, dy). */
export const lado = ([dx, dy]) => { const t = (Math.atan2(dy, dx) / G + 360) % 360; return ["d", "cd", "c", "ce", "e", "be", "b", "bd"][Math.round(t / 45) % 8]; };
export const nome = (q, p, centro, t, c = "dado") => q.txt(p, t, lado(menos(p, centro)), c);
export const seta = (q, a, b, c = "dado", estilo = "") => { const d = dist(a, b), u = vezes(menos(b, a), 1 / d), r = 11 / q.k, n = [-u[1], u[0]], e = mais(b, vezes(u, -r)); q.seg(a, b, c, estilo); q.linha([mais(e, vezes(n, r * 0.5)), b, mais(e, vezes(n, -r * 0.5))], c, estilo.replace("tracejo", "")); };
/** Ciclo trigonométrico. caixa: limites, para caber o eixo das tangentes. */
export function ciclo({ caixa = [-1.45, 1.45, -1.25, 1.25], alto = 360, borda = 36, arco } = {}) {
  const q = quadro(caixa, { alto, borda });
  q.eixos([caixa[0], caixa[1]], [caixa[2], caixa[3]], "cos", "sin");
  if (arco) q.arco(O, 1, ...arco); else q.circ(O, 1);
  return Object.assign(q, {
    raio: (x, t, c = "dado", l) => { q.seg(O, P(x), c, "fino"); q.ponto(P(x), c); if (t) q.txt(P(x), t, l ?? lado(P(x)), c); },
    /** Giro de a até b graus, com raio em unidades; passa de 180 sem problema. */
    giro: (a, b, t, c = "dado", r = 0.28, em = (a + b) / 2) => { q.arco(O, r, a, b, c, "fino"); if (t) q.txt(polar(O, r + 17 / q.k, em), t, "m", c); },
    seno: (x, c = "pede", t) => { q.seg([cos(x), 0], P(x), c); if (t) q.txt([cos(x), sen(x) / 2], t, cos(x) >= 0 ? "e" : "d", c); },
    cosseno: (x, c = "pede", t) => { q.seg(O, [cos(x), 0], c); if (t) q.txt([cos(x) / 2, 0], t, sen(x) >= 0 ? "b" : "c", c); },
    prumo: (x, c = "dado") => q.seg(P(x), [cos(x), 0], c, "tracejo fino"),
    tangente: (y0, y1) => q.seg([1, y0], [1, y1], "dado", "apoio"),
  });
}
/** Gráfico com y achatado por `k`. Os rótulos de x vêm como [valor, texto]. */
export function grafico([a, b], [y0, y1], k, marcas = [], { alto = 260, borda = 34 } = {}) {
  const q = quadro([a, b, y0 * k, y1 * k], { alto, borda });
  q.eixos([a, b], [y0 * k, y1 * k]);
  return Object.assign(q, {
    f: (g, de, ate, c = "dado", e = "") => q.linha(Array.from({ length: 121 }, (_, i) => { const x = de + ((ate - de) * i) / 120; return [x, g(x) * k]; }), c, e),
    pinta: (g, de, ate, c = "dado") => q.regiao([[de, 0], ...Array.from({ length: 121 }, (_, i) => { const x = de + ((ate - de) * i) / 120; return [x, g(x) * k]; }), [ate, 0]], c),
    p: (x, y) => [x, y * k],
    marca: (x, t, c = "dado", l = "b") => { q.seg([x, -4 / q.k], [x, 4 / q.k], c, "fino"); q.txt([x, 0], t, l, c); },
  }, marcas.forEach(([x, t]) => { q.seg([x, -4 / q.k], [x, 4 / q.k], "dado", "fino"); q.txt([x, 0], t, "b"); }));
}
/** Texto a `r` pixels do ponto v, na direção de g graus. */
export const rotulo = (q, v, g, r, t, c = "dado") => q.txt(polar(v, r / q.k, g), t, "m", c);
export { meio };
