"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ProsaLema } from "@/components/atlas/ProsaLema";
import { useTheme } from "@/components/theme-provider";
import { PAINEL } from "@/lib/destino";
import { CONSTELACOES, abrirQuestao } from "./constelacoes";
import { ASSUNTOS, enderecoBanco, questoes, type LemaVitrine } from "./dados";
import { Formula } from "./Lema";
import s from "./landing.module.css";

interface Estrela {
  x: number;
  y: number;
  raio: number;
  lema: LemaVitrine;
  /** Lugar no céu. Os pontos chegam antes dos textos, e é por ele que cada um acha o seu. */
  i?: number;
}

const VOLTA = Math.PI * 2;

/** Cada lema vira um ponto; o setor é a matéria. A semente fixa mantém o céu igual em toda visita. */
function montarCeu(lemas: LemaVitrine[]) {
  let semente = 7;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  let inicio = -1.9;
  const setores = new Map<string, [number, number]>();
  for (const m of ASSUNTOS) {
    const parte = lemas.length ? lemas.filter((l) => l[1] === m).length / lemas.length : 1 / ASSUNTOS.length;
    const largura = VOLTA * (0.35 / ASSUNTOS.length + 0.65 * parte);
    setores.set(m, [inicio, largura]);
    inicio += largura;
  }
  const estrelas: Estrela[] = lemas
    .filter((l) => setores.has(l[1]))
    .map((lema, i) => {
      const [a, w] = setores.get(lema[1])!;
      const t = a + w * (0.05 + 0.9 * sorteio());
      const r = 0.14 + 0.83 * Math.sqrt(sorteio());
      return { x: 0.5 + Math.cos(t) * r * 0.47, y: 0.5 + Math.sin(t) * r * 0.47, raio: sorteio() ** 4 * 3.2 + 1, lema, i };
    });
  return { estrelas, angulos: [...setores.values()].map(([a]) => a) };
}

/** O mesmo céu em SVG. Já vem desenhado na página e sai de cena quando o canvas assume, para ninguém ver o mapa vazio. */
function CeuPronto({ estrelas, angulos }: ReturnType<typeof montarCeu>) {
  const mil = (v: number) => Math.round(v * 1000);
  const raia = (a: number, r: number) => `${mil(0.5 + Math.cos(a) * r)} ${mil(0.5 + Math.sin(a) * r)}`;
  // Pontos de tamanho parecido dividem um traçado só: são sete no lugar de mais de mil círculos
  const tamanhos = new Map<number, string>();
  for (const p of estrelas) {
    const raio = Math.round(p.raio * 2) / 2;
    tamanhos.set(raio, `${tamanhos.get(raio) || ""}M${mil(p.x)} ${mil(p.y)}h0`);
  }
  return (
    <svg className={s.ceuPronto} viewBox="0 0 1000 1000" fill="none" stroke="var(--tinta)" strokeLinecap="round" aria-hidden="true">
      <g stroke="var(--linha)">
        {[160, 320, 470].map((r) => (
          <circle key={r} cx="500" cy="500" r={r} vectorEffect="non-scaling-stroke" />
        ))}
        <path d={angulos.map((a) => `M${raia(a, 0.07)}L${raia(a, 0.47)}`).join("")} vectorEffect="non-scaling-stroke" suppressHydrationWarning />
      </g>
      <circle cx="500" cy="500" r="485" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      {[...tamanhos].map(([raio, d]) => (
        <path key={raio} d={d} strokeWidth={(raio * 2000) / 950} suppressHydrationWarning />
      ))}
    </svg>
  );
}

/* A questão desta visita. No servidor ainda não há uma: ela só aparece depois de escolhida, para não trocar na frente da pessoa. */
let desta: number | null = null;
const ouvintes = new Set<() => void>();
const questaoDaVisita = {
  ouvir(avisar: () => void) {
    ouvintes.add(avisar);
    return () => {
      ouvintes.delete(avisar);
      if (!ouvintes.size) desta = null;
    };
  },
  ler: () => (desta ??= abrirQuestao()),
  noServidor: () => null,
  outra() {
    desta = abrirQuestao();
    ouvintes.forEach((avisar) => avisar());
  },
};

interface Props {
  lemas: LemaVitrine[];
  total: number | null;
  porAssunto: Record<string, number>;
  temConta: boolean;
  /** Só existe quando os textos dos lemas não vieram. */
  tentarDeNovo?: () => void;
}

export function MapaLemas({ lemas, total, porAssunto, temConta, tentarDeNovo }: Props) {
  const { isLight } = useTheme();
  const tela = useRef<HTMLCanvasElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const heroi = useRef<HTMLElement>(null);
  const ficha = useRef<HTMLElement>(null);
  const sorteada = useSyncExternalStore(questaoDaVisita.ouvir, questaoDaVisita.ler, questaoDaVisita.noServidor);
  const qual = sorteada ?? 0;
  const [passo, setPasso] = useState(0);
  const [recado, setRecado] = useState("");
  const [valor, setValor] = useState("");
  const [marcada, setEscolhida] = useState<Estrela | null>(null);
  const [apontada, setSobre] = useState<Estrela | null>(null);
  const [lugar, setLugar] = useState<{ left: number; top: number } | null>(null);
  const [desenhado, setDesenhado] = useState(false);

  const { estrelas, angulos } = useMemo(() => montarCeu(lemas), [lemas]);
  // Quem tocou num ponto antes de o texto chegar vê o texto entrar no mesmo lugar
  const comTexto = (e: Estrela | null) => (e?.i === undefined ? e : (estrelas[e.i] ?? null));
  const escolhida = comTexto(marcada);
  const sobre = comTexto(apontada);
  const c = CONSTELACOES[qual];
  const dica = passo < 4 ? recado || c.dicas[passo] : "Você resolveu, e o caminho foi todo seu. É assim em cada questão daqui.";

  const desenhar = useCallback(() => {
    const cv = tela.current;
    const g = cv?.getContext("2d");
    if (!cv || !g || !caixa.current) return;
    const cor = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const tinta = cor("--tinta");
    const linha = cor("--linha");
    const traco = cor("--traco");
    const D = caixa.current.clientWidth;
    const dpr = devicePixelRatio || 1;
    cv.width = cv.height = D * dpr;
    g.scale(dpr, dpr);
    const circulo = (x: number, y: number, r: number) => {
      g.beginPath();
      g.arc(x, y, r, 0, VOLTA);
    };
    g.strokeStyle = linha;
    g.lineWidth = 1;
    for (const q of [0.16, 0.32, 0.47]) {
      circulo(D / 2, D / 2, D * q);
      g.stroke();
    }
    for (const a of angulos) {
      g.beginPath();
      g.moveTo(D / 2 + Math.cos(a) * D * 0.07, D / 2 + Math.sin(a) * D * 0.07);
      g.lineTo(D / 2 + Math.cos(a) * D * 0.47, D / 2 + Math.sin(a) * D * 0.47);
      g.stroke();
    }
    circulo(D / 2, D / 2, D * 0.485);
    g.lineWidth = 2.5;
    g.strokeStyle = tinta;
    g.stroke();
    g.fillStyle = tinta;
    for (const p of estrelas) {
      g.globalAlpha = escolhida && escolhida.lema[1] !== p.lema[1] ? 0.2 : 1;
      circulo(p.x * D, p.y * D, (p.raio * D) / 950);
      g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = traco;
    g.lineWidth = 4;
    g.lineCap = "round";
    for (let i = 1; i <= passo && i < 4; i++) {
      g.setLineDash(i === 3 && passo < 4 ? [3, 12] : []);
      g.beginPath();
      g.moveTo(c.nos[i - 1].x * D, c.nos[i - 1].y * D);
      g.lineTo(c.nos[i].x * D, c.nos[i].y * D);
      g.stroke();
    }
    g.setLineDash([]);
    if (escolhida) {
      g.lineWidth = 3;
      circulo(escolhida.x * D, escolhida.y * D, 13);
      g.stroke();
      g.fillStyle = traco;
      circulo(escolhida.x * D, escolhida.y * D, 6);
      g.fill();
    }
  }, [angulos, c, escolhida, estrelas, passo]);

  /* Na tela larga a ficha abre ao lado do ponto; na estreita, embaixo do mapa. */
  const posicionar = useCallback(() => {
    const h = heroi.current?.getBoundingClientRect();
    const b = caixa.current?.getBoundingClientRect();
    if (!escolhida || !h || !b || !ficha.current || !matchMedia("(min-width: 1001px)").matches) return setLugar(null);
    const x = b.x - h.x + escolhida.x * b.width;
    const y = b.y - h.y + escolhida.y * b.height;
    const w = ficha.current.offsetWidth;
    setLugar({
      left: Math.max(20, Math.min(x + 34 + w > h.width - 20 ? x - 34 - w : x + 34, h.width - w - 20)),
      top: Math.max(84, Math.min(y - 70, h.height - ficha.current.offsetHeight - 24)),
    });
  }, [escolhida]);

  useEffect(() => {
    // O tema troca as variáveis de cor no html; o quadro seguinte já lê as novas
    const id = requestAnimationFrame(() => {
      desenhar();
      setDesenhado(true);
    });
    const olho = new ResizeObserver(desenhar);
    if (caixa.current) olho.observe(caixa.current);
    return () => {
      cancelAnimationFrame(id);
      olho.disconnect();
    };
  }, [desenhar, isLight]);

  useEffect(() => {
    const id = requestAnimationFrame(posicionar);
    addEventListener("resize", posicionar);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener("resize", posicionar);
    };
  }, [posicionar]);

  useEffect(() => {
    if (!escolhida) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setEscolhida(null);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [escolhida]);

  const perto = (e: React.PointerEvent | React.MouseEvent) => {
    const r = tela.current!.getBoundingClientRect();
    const x = (e.clientX - r.x) / r.width;
    const y = (e.clientY - r.y) / r.height;
    let melhor: Estrela | null = null;
    let menor = (24 / r.width) ** 2;
    for (const p of estrelas) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < menor) {
        menor = d;
        melhor = p;
      }
    }
    return melhor;
  };

  const andar = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && escolhida) {
      e.preventDefault();
      ficha.current?.querySelector("h2")?.focus();
      return;
    }
    const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!v) return;
    e.preventDefault();
    const o = escolhida || { x: 0.5, y: 0.5 };
    let melhor: Estrela | null = null;
    let menor = 9;
    for (const p of estrelas) {
      const x = p.x - o.x;
      const y = p.y - o.y;
      const frente = x * v[0] + y * v[1];
      if (p === escolhida || frente <= 0.004) continue;
      const d = Math.hypot(x, y);
      const custo = d * (1 + 2 * (1 - frente / d));
      if (custo < menor) {
        menor = custo;
        melhor = p;
      }
    }
    if (melhor) setEscolhida(melhor);
  };

  const outro = () => {
    if (!escolhida) return;
    const mesma = estrelas.filter((p) => p.lema[1] === escolhida.lema[1] && p.lema[2] && p.lema[4]);
    setEscolhida(mesma[(mesma.indexOf(escolhida) + 1 + Math.floor(Math.random() * Math.max(1, mesma.length - 2))) % mesma.length] || escolhida);
  };

  const conferir = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseFloat(valor.replace(",", "."));
    if (n === c.resposta) {
      setPasso(4);
      setRecado("");
    } else {
      setRecado(Number.isNaN(n) ? "Escreva um número para fechar o traço." : c.erros[n] || "Ainda não fecha. Refaça a última conta e compare com o que cada lema te deu.");
    }
  };

  const assunto = escolhida?.lema[1];

  return (
    <section className={s.heroi} ref={heroi} id="inicio">
      <div className={s.carta} ref={caixa}>
        {!desenhado && <CeuPronto estrelas={estrelas} angulos={angulos} />}
        <canvas
          ref={tela}
          tabIndex={0}
          role="application"
          aria-label="Mapa de lemas, agrupados por matéria. Use as setas para andar de um lema a outro e Enter para ler o lema escolhido."
          style={{ cursor: sobre ? "pointer" : "crosshair" }}
          onPointerMove={(e) => setSobre(perto(e))}
          onPointerLeave={() => setSobre(null)}
          onClick={(e) => {
            setEscolhida(perto(e));
            tentarDeNovo?.();
          }}
          onKeyDown={andar}
        />
        <p className="sr-only" aria-live="polite">
          {escolhida?.lema[0] && (
            <>
              <ProsaLema texto={escolhida.lema[0]} />, {escolhida.lema[1]}
            </>
          )}
        </p>
        {c.nos.map((no, i) =>
          sorteada === null || i > passo ? null : (
            <button
              key={`${qual}-${i}`}
              type="button"
              className={s.no}
              data-lado={no.lado}
              data-aberto={(i === 3 && passo < 4) || undefined}
              data-proximo={(i === passo && passo < 3) || undefined}
              style={{ left: `${no.x * 100}%`, top: `${no.y * 100}%` }}
              onClick={() => {
                if (i < passo && no.lema) setEscolhida({ x: no.x, y: no.y, raio: 1, lema: no.lema });
                else if (i === passo && passo < 3) {
                  setPasso(passo + 1);
                  setRecado("");
                }
              }}
            >
              <span>{no.nome}</span>
            </button>
          ),
        )}
        {sobre?.lema[0] && sobre !== escolhida && (
          // O balão anda para o lado conforme o ponto, para nunca sair do mapa; perto do topo, abre para baixo
          <div
            className={s.dica}
            style={{ left: `${sobre.x * 100}%`, top: `${sobre.y * 100}%`, translate: `${-sobre.x * 100}% ${sobre.y < 0.24 ? "18px" : "calc(-100% - 14px)"}` }}
          >
            <b>
              <ProsaLema texto={sobre.lema[0]} />
            </b>
            <Formula key={sobre.lema[0]} texto={sobre.lema[3]} noBalao />
          </div>
        )}
      </div>

      <div className={s.heroiTexto}>
        <div className={s.chamada}>
          <h1>
            <span>Aprenda a</span> <span>resolver.</span>
          </h1>
          <p>
            Travou? A IA acha o passo que falhou e te ajuda a chegar na resposta. São {total ? questoes(total) : "milhares de questões"} de concurso, vestibular e
            olimpíada.
          </p>
          <Link className={`at-botao ${s.acao}`} href={temConta ? PAINEL : "/questoes"}>
            {temConta ? "Abrir meu painel" : "Fazer questões"}
          </Link>
          <p className={s.semConta}>
            {temConta ? (
              <>
                Seus números e o que rever hoje. Ou vá direto <Link href="/questoes">às questões</Link>.
              </>
            ) : (
              <>
                Dá para resolver sem conta. <Link href="/login?tab=signup">Criar a sua é grátis</Link>.
              </>
            )}
          </p>
        </div>
        <div className={s.pergunta} data-espera={sorteada === null || undefined}>
          <p>
            <b>{c.pergunta}</b>
          </p>
          <output aria-live="polite">{dica}</output>
          {passo === 3 && (
            <form onSubmit={conferir}>
              <input value={valor} onChange={(e) => setValor(e.target.value)} inputMode="decimal" autoComplete="off" aria-label="Sua resposta" placeholder="Sua resposta" />
              <button>Traçar</button>
            </form>
          )}
          <button
            type="button"
            className="at-texto"
            onClick={() => {
              questaoDaVisita.outra();
              setPasso(0);
              setRecado("");
              setValor("");
              setEscolhida(null);
            }}
          >
            Trocar a questão
          </button>
        </div>
      </div>

      {escolhida && (
        <aside className={s.ficha} ref={ficha} aria-label="Lema escolhido" style={lugar || undefined}>
          <h2 tabIndex={-1}>{escolhida.lema[0] ? <ProsaLema texto={escolhida.lema[0]} /> : tentarDeNovo ? "Este lema não abriu" : "Abrindo o lema"}</h2>
          <button type="button" className={`at-ic ${s.fechar}`} aria-label="Fechar" onClick={() => setEscolhida(null)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
          {!escolhida.lema[0] && <p>{tentarDeNovo ? "Toque no ponto de novo para tentar outra vez." : `Lema de ${assunto}.`}</p>}
          {escolhida.lema[3] && <Formula texto={escolhida.lema[3]} />}
          {escolhida.lema[2] && (
            <p>
              <b>Quando usar</b>
              <ProsaLema texto={escolhida.lema[2]} />
            </p>
          )}
          {escolhida.lema[4] && (
            <p>
              <b>Por que vale</b>
              <ProsaLema texto={escolhida.lema[4]} />
            </p>
          )}
          <div className={s.fichaLinks}>
            {escolhida.lema[0] && (
              <button type="button" className="at-texto" onClick={outro}>
                Outro lema de {assunto}
              </button>
            )}
            {escolhida.lema[5] && (
              <Link className="at-texto" href={`/lemas?lema=${escolhida.lema[5]}`}>
                Abrir em Lemas
              </Link>
            )}
            {assunto && porAssunto[assunto] > 0 && (
              <Link className="at-texto" href={enderecoBanco(undefined, assunto)}>
                Fazer questões do assunto
              </Link>
            )}
          </div>
        </aside>
      )}
    </section>
  );
}
