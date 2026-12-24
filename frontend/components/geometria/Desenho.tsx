import { memo } from "react";
import { numero, papelDe, type Construcao } from "@/lib/geometria";
import { dist, lugarDoTexto, naCurva, noLugar, passoDaGrade, projeta, type Forma, type Formas, type Pt } from "@/lib/geometria-calculo";
import g from "./quadro.module.css";

export interface Vista {
  cx: number;
  cy: number;
  /** Pixels por unidade. */
  esc: number;
}
export interface Tamanho {
  w: number;
  h: number;
}

export const naTela = (v: Vista, t: Tamanho, p: Pt): Pt => ({ x: t.w / 2 + (p.x - v.cx) * v.esc, y: t.h / 2 - (p.y - v.cy) * v.esc });
export const noQuadro = (v: Vista, t: Tamanho, p: Pt): Pt => ({ x: v.cx + (p.x - t.w / 2) / v.esc, y: v.cy - (p.y - t.h / 2) / v.esc });

/** O pedaço de uma linha que aparece, com folga. */
function recorta(f: Extract<Forma, { t: "linha" }>, v: Vista, t: Tamanho): [Pt, Pt] {
  const meio = projeta({ ...f, de: -Infinity, ate: Infinity }, { x: v.cx, y: v.cy });
  const alcance = (t.w + t.h) / v.esc / Math.hypot(f.d.x, f.d.y);
  const prende = (s: number) => Math.min(f.ate, Math.max(f.de, s));
  return [noLugar(f, prende(meio - alcance)), noLugar(f, prende(meio + alcance))];
}

export const Grade = memo(function Grade({ vista, tam }: { vista: Vista; tam: Tamanho }) {
  const passo = passoDaGrade(1 / vista.esc);
  const canto = noQuadro(vista, tam, { x: 0, y: tam.h });
  const outro = noQuadro(vista, tam, { x: tam.w, y: 0 });
  const conta = (a: number, b: number) => {
    const de = Math.ceil(a / passo);
    return Array.from({ length: Math.max(0, Math.floor(b / passo) - de + 1) }, (_, i) => (de + i) * passo);
  };
  const [xs, ys] = [conta(canto.x, outro.x), conta(canto.y, outro.y)];
  const o = naTela(vista, tam, { x: 0, y: 0 });
  // Os números acompanham o eixo; com o eixo fora da tela, ficam na beirada
  const yNumero = Math.min(tam.h - 8, Math.max(18, o.y + 18));
  const xNumero = Math.min(tam.w - 8, Math.max(26, o.x - 7));
  const texto = (v: number) => numero(v).replace("-", "\u2212");
  const cabe = (v: number) => Math.abs(v) > passo / 2 && (passo * vista.esc >= 9 * texto(v).length || Math.round(v / passo) % 2 === 0);
  return (
    <g className={g.grade} aria-hidden="true">
      {xs.map((x) => (
        <line key={`x${x}`} x1={naTela(vista, tam, { x, y: 0 }).x} x2={naTela(vista, tam, { x, y: 0 }).x} y1={0} y2={tam.h} />
      ))}
      {ys.map((y) => (
        <line key={`y${y}`} y1={naTela(vista, tam, { x: 0, y }).y} y2={naTela(vista, tam, { x: 0, y }).y} x1={0} x2={tam.w} />
      ))}
      <line className={g.eixo} x1={0} x2={tam.w} y1={o.y} y2={o.y} />
      <line className={g.eixo} y1={0} y2={tam.h} x1={o.x} x2={o.x} />
      {passo >= 0.01 && xs.filter(cabe).map((x) => (
        <text key={`t${x}`} x={naTela(vista, tam, { x, y: 0 }).x} y={yNumero} textAnchor="middle">
          {texto(x)}
        </text>
      ))}
      {passo >= 0.01 && ys.filter((y) => Math.abs(y) > passo / 2).map((y) => (
        <text key={`u${y}`} x={xNumero} y={naTela(vista, tam, { x: 0, y }).y + 4.5} textAnchor="end">
          {texto(y)}
        </text>
      ))}
    </g>
  );
});

/** Para que lado vai o nome do ponto: longe dos segmentos que saem dele. */
function ladoDoNome(c: Construcao, formas: Formas, id: string): Pt {
  const p = formas.get(id) as Pt;
  let [x, y] = [0, 0];
  for (const q of c) {
    if (q.tipo !== "segmento" || !q.de.includes(id)) continue;
    const outro = formas.get(q.de[0] === id ? q.de[1] : q.de[0]) as Pt | null;
    const d = outro ? dist(outro, p) : 0;
    if (outro && d) [x, y] = [x - (outro.x - p.x) / d, y - (outro.y - p.y) / d];
  }
  const n = Math.hypot(x, y);
  return n > 0.25 ? { x: x / n, y: y / n } : { x: 0.7, y: 0.7 };
}

interface Props {
  construcao: Construcao;
  formas: Formas;
  vista: Vista;
  tam: Tamanho;
  escolhidos: string[];
  /** Passos que ainda são só promessa: aparecem tracejados. */
  fantasmas?: Set<string>;
}

export function Desenho({ construcao, formas, vista, tam, escolhidos, fantasmas }: Props) {
  const T = (p: Pt) => naTela(vista, tam, p);
  const camada = (tipos: Forma["t"][]) => construcao.filter((p) => tipos.includes(formas.get(p.id)?.t as Forma["t"]));
  const marcas = (id: string, papel: string) => ({
    "data-papel": papel,
    "data-escolhido": escolhidos.includes(id) || undefined,
    "data-fantasma": fantasmas?.has(id) || undefined,
  });

  // Os nomes de retas e círculos desviam dos pontos e das medidas
  const ocupado = construcao.flatMap((p) => {
    const f = formas.get(p.id);
    const onde = f?.t === "ponto" ? f : f && lugarDoTexto(f, 1 / vista.esc);
    return onde ? [T(onde)] : [];
  });
  const livre = (q: Pt) => q.x > 30 && q.x < tam.w - 70 && q.y > 60 && q.y < tam.h - 30 && ocupado.every((o) => dist(o, q) > 36);

  // O nome gira em volta do ponto até não cair em cima de outro ponto nem de outro nome
  const nomes = new Map<string, Pt>();
  const pontos = camada(["ponto"]).map((p) => ({ p, q: T(formas.get(p.id) as Pt) }));
  for (const { p, q } of pontos) {
    const lado = ladoDoNome(construcao, formas, p.id);
    const lugares = [0, 45, -45, 90, -90, 135, -135, 180].map((graus) => {
      const [c, n] = [Math.cos((graus * Math.PI) / 180), Math.sin((graus * Math.PI) / 180)];
      return { x: q.x + (lado.x * c - lado.y * n) * 19, y: q.y - (lado.x * n + lado.y * c) * 19 };
    });
    nomes.set(p.id, lugares.find((n) => pontos.every((o) => o.p.id === p.id || dist(o.q, n) > 15) && [...nomes.values()].every((o) => dist(o, n) > 18)) ?? lugares[0]);
  }

  return (
    <g>
      {camada(["poligono"]).map((p) => {
        const f = formas.get(p.id) as Extract<Forma, { t: "poligono" }>;
        return <polygon key={p.id} className={g.area} {...marcas(p.id, papelDe(p))} points={f.pts.map((q) => Object.values(T(q)).join(",")).join(" ")} />;
      })}
      {camada(["linha", "circulo"]).map((p) => {
        const f = formas.get(p.id)!;
        const m = marcas(p.id, papelDe(p));
        if (f.t === "circulo") {
          const c = T(f.c);
          const volta = [60, 45, 75, 30, 105, 120, 135, 150, 210, 240, 300, 330].map((a) => T(naCurva(f, (a * Math.PI) / 180)!));
          const n = volta.find(livre) ?? volta[0];
          return (
            <g key={p.id} className={g.linha} {...m}>
              <circle cx={c.x} cy={c.y} r={f.r * vista.esc} />
              <text x={n.x + 8} y={n.y - 8}>{p.nome}</text>
            </g>
          );
        }
        if (f.t !== "linha") return null;
        const [a, b] = recorta(f, vista, tam).map(T);
        const comprida = f.ate === Infinity && p.nome;
        // O nome da reta fica perto de onde ela sai da tela
        const dentroDaTela = [0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.45, 0.4, 0.3, 0.2, 0.1]
          .map((s) => ({ x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s }))
          .find(livre);
        return (
          <g key={p.id} className={g.linha} {...m}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
            {comprida && dentroDaTela && <text x={dentroDaTela.x + 9} y={dentroDaTela.y - 9}>{p.nome}</text>}
          </g>
        );
      })}
      {camada(["angulo", "distancia", "area"]).map((p) => {
        const f = formas.get(p.id)!;
        const m = marcas(p.id, papelDe(p));
        const onde = T(lugarDoTexto(f, 1 / vista.esc)!);
        if (f.t === "angulo") {
          const v = T(f.v);
          const [u, w] = [f.a, f.b].map((q) => {
            const d = T(q);
            const n = Math.hypot(d.x - v.x, d.y - v.y);
            return { x: (d.x - v.x) / n, y: (d.y - v.y) / n };
          });
          const reto = Math.abs(f.valor - 90) < 1e-6;
          const r = reto ? 14 : 26;
          const d = reto
            ? `M${v.x + u.x * r} ${v.y + u.y * r}l${w.x * r} ${w.y * r}L${v.x + w.x * r} ${v.y + w.y * r}`
            : `M${v.x + u.x * r} ${v.y + u.y * r}A${r} ${r} 0 0 ${u.x * w.y - u.y * w.x > 0 ? 1 : 0} ${v.x + w.x * r} ${v.y + w.y * r}`;
          return (
            <g key={p.id} className={g.medida} {...m}>
              <path d={d} />
              <text x={onde.x} y={onde.y + 5} textAnchor="middle">{numero(f.valor)}°</text>
            </g>
          );
        }
        return (
          <g key={p.id} className={g.medida} {...m}>
            {f.t === "distancia" && <line x1={T(f.a).x} y1={T(f.a).y} x2={T(f.b).x} y2={T(f.b).y} />}
            <text x={onde.x} y={onde.y + 5} textAnchor="middle">{"valor" in f ? numero(f.valor) : ""}</text>
          </g>
        );
      })}
      {camada(["ponto"]).map((p) => {
        const q = T(formas.get(p.id) as Pt);
        const nome = nomes.get(p.id)!;
        return (
          <g key={p.id} className={g.ponto} {...marcas(p.id, papelDe(p))} data-preso={p.tipo !== "ponto" || undefined}>
            <circle className={g.halo} cx={q.x} cy={q.y} r={13} />
            <circle cx={q.x} cy={q.y} r={5.5} />
            <text x={nome.x} y={nome.y + 6} textAnchor="middle">{p.nome}</text>
          </g>
        );
      })}
    </g>
  );
}
