"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  descreve,
  descreveTudo,
  FERRAMENTAS,
  leNumero,
  muda,
  nomeDe,
  nomeRuim,
  numero,
  papelDe,
  PRONTAS,
  remove,
  acrescenta,
  temNome,
  type Construcao,
  type Papel,
  type Passo,
} from "@/lib/geometria";
import { calcula, medidas, passoDaGrade, type Formas, type Pt } from "@/lib/geometria-calculo";
import { acerta, arrasta, empurra, seguram, toca, type Andamento, type Mesa } from "@/lib/geometria-toque";
import { Desenho, Grade, noQuadro, type Tamanho, type Vista } from "./Desenho";
import { Icone } from "./icones";
import g from "./quadro.module.css";

interface Props {
  inicial?: Construcao;
  /** Chamado a cada mudança, com a construção e uma frase por passo. */
  aoMudar?: (construcao: Construcao, frases: string[]) => void;
  onClose?: () => void;
  /** Ocupa a altura de quem o segura (modo foco). */
  inteiro?: boolean;
}

const GRUPOS = [...new Set(FERRAMENTAS.filter((f) => f.grupo !== "Mexer").map((f) => f.grupo))];
const PAPEIS: [Papel, string][] = [
  ["dado", "Dado"],
  ["pedido", "Pedido"],
  ["achado", "Descoberto"],
];
const ZOOM = [0.02, 4000];
const limita = (v: number, [a, b]: number[]) => Math.min(b, Math.max(a, v));

function enquadra(formas: Formas, tam: Tamanho): Vista {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  const inclui = (x: number, y: number) => ([x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)]);
  for (const f of formas.values()) {
    if (f?.t === "ponto") inclui(f.x, f.y);
    if (f?.t === "circulo") {
      inclui(f.c.x - f.r, f.c.y - f.r);
      inclui(f.c.x + f.r, f.c.y + f.r);
    }
  }
  if (x0 === Infinity) return { cx: 0, cy: 0, esc: 40 };
  const esc = Math.min((tam.w - 130) / Math.max(x1 - x0, 1e-6), (tam.h - 150) / Math.max(y1 - y0, 1e-6), 90);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, esc: limita(Math.max(esc, 1e-6), ZOOM) };
}

/** Campo de número que só vale quando a pessoa termina de escrever. */
function CampoNumero({ rotulo, valor, aoValer, serve = () => true }: { rotulo: string; valor: number; aoValer: (v: number) => void; serve?: (v: number) => boolean }) {
  const [texto, setTexto] = useState<string>();
  const v = leNumero(texto ?? numero(valor));
  const ruim = texto !== undefined && (v === null || !serve(v));
  const vale = () => {
    if (texto !== undefined && v !== null && serve(v)) aoValer(v);
    setTexto(undefined);
  };
  return (
    <label className={g.numero}>
      {rotulo}
      <input
        className="at-entrada"
        inputMode="text"
        value={texto ?? numero(valor)}
        aria-invalid={ruim || undefined}
        onClick={(e) => texto === undefined && e.currentTarget.select()}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={vale}
        onKeyDown={(e) => e.key === "Enter" && vale()}
      />
    </label>
  );
}

function CampoNome({ construcao, passo, aoMudar }: { construcao: Construcao; passo: Passo; aoMudar: (nome: string) => void }) {
  const [texto, setTexto] = useState<string>();
  const erro = texto === undefined || texto === passo.nome ? null : nomeRuim(construcao, passo.id, texto);
  const vale = () => {
    if (texto !== undefined && !erro && texto !== passo.nome) aoMudar(texto);
    setTexto(undefined);
  };
  return (
    <label className={g.numero}>
      Nome
      <input className="at-entrada" maxLength={4} value={texto ?? passo.nome ?? ""} aria-invalid={Boolean(erro) || undefined} title={erro ?? undefined} onClick={(e) => texto === undefined && e.currentTarget.select()} onChange={(e) => setTexto(e.target.value.trim())} onBlur={vale} onKeyDown={(e) => e.key === "Enter" && vale()} />
    </label>
  );
}

type Gesto =
  | { tipo: "toque"; de: Pt; alvo?: string }
  | { tipo: "arrasto"; de: Pt; alvo: string }
  | { tipo: "vista"; de: Pt; vista: Vista }
  | { tipo: "pinca"; dist: number; ancora: Pt; vista: Vista }
  | { tipo: "nada" };

export default function QuadroGeometria({ inicial, aoMudar, onClose, inteiro }: Props) {
  const [historia, setHistoria] = useState<{ lista: Construcao[]; i: number }>(() => ({ lista: [inicial ?? []], i: 0 }));
  const base = historia.lista[historia.i];
  const [andamento, setAndamento] = useState<Andamento | null>(null);
  const [arrastando, setArrastando] = useState<Construcao | null>(null);
  const [ferramenta, setFerramenta] = useState("mover");
  const [escolhido, setEscolhido] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [raio, setRaio] = useState(3);
  const [graus, setGraus] = useState(60);
  const [solto, setSolto] = useState<Pt>({ x: 0, y: 0 });
  const [grade, setGrade] = useState(true);
  const [ima, setIma] = useState(true);
  const [passos, setPassos] = useState(false);
  const [cheia, setCheia] = useState(false);
  const [vista, setVista] = useState<Vista>({ cx: 0, cy: 0, esc: 40 });
  const [tam, setTam] = useState<Tamanho>({ w: 0, h: 0 });
  const [cursor, setCursor] = useState<{ p: Pt; dedo: boolean } | null>(null);
  const [soltando, setSoltando] = useState<Pt | null>(null);

  const svg = useRef<SVGSVGElement>(null);
  const dedos = useRef(new Map<number, Pt>());
  const gesto = useRef<Gesto>({ tipo: "nada" });
  const mediu = useRef(false);

  const atual = arrastando ?? andamento?.construcao ?? base;
  const formas = useMemo(() => calcula(atual), [atual]);
  const passo = atual.find((p) => p.id === escolhido);
  const usada = FERRAMENTAS.find((f) => f.id === ferramenta)!;
  const valorDado = ferramenta === "circuloRaio" ? raio : ferramenta === "anguloDado" ? graus : undefined;

  const mesa = useCallback(
    (dedo: boolean): Mesa => ({ px: 1 / vista.esc, alcance: dedo ? 18 : 9, ima: ima ? passoDaGrade(1 / vista.esc) : null }),
    [vista.esc, ima],
  );

  /* ---- História ---- */
  const grava = useCallback((nova: Construcao) => {
    setHistoria((h) => (nova === h.lista[h.i] ? h : { lista: [...h.lista.slice(Math.max(0, h.i - 99), h.i + 1), nova], i: Math.min(h.i + 1, 100) }));
    setAndamento(null);
    setAviso(undefined);
  }, []);
  const vai = (d: number) => {
    setAviso(undefined);
    if (andamento) return setAndamento(null);
    setHistoria((h) => ({ ...h, i: limita(h.i + d, [0, h.lista.length - 1]) }));
  };

  const avisar = useRef(aoMudar);
  useEffect(() => {
    avisar.current = aoMudar;
  }, [aoMudar]);
  const avisado = useRef(base);
  useEffect(() => {
    if (avisado.current === base) return;
    avisado.current = base;
    avisar.current?.(base, descreveTudo(base, medidas(calcula(base))));
  }, [base]);

  const troca = (id: string) => {
    setFerramenta(id);
    setAndamento(null);
    setAviso(undefined);
    setCursor(null);
    if (id !== "mover") setEscolhido(undefined);
  };

  /* ---- Tamanho e vista ---- */
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const observador = new ResizeObserver(([e]) => {
      const novo = { w: e.contentRect.width, h: e.contentRect.height };
      if (!novo.w || !novo.h) return;
      setTam(novo);
      if (!mediu.current) {
        mediu.current = true;
        setVista(enquadra(calcula(inicial ?? []), novo));
      }
    });
    observador.observe(el);
    return () => observador.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `inicial` só vale na abertura
  }, []);

  const aproxima = useCallback(
    (k: number, em?: Pt) =>
      setVista((v) => {
        const p = em ?? { x: tam.w / 2, y: tam.h / 2 };
        const fixo = noQuadro(v, tam, p);
        const esc = limita(v.esc * k, ZOOM);
        return { esc, cx: fixo.x - (p.x - tam.w / 2) / esc, cy: fixo.y + (p.y - tam.h / 2) / esc };
      }),
    [tam],
  );
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    // Precisa ser "não passivo" para a página não rolar junto
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      const c = el.getBoundingClientRect();
      aproxima(Math.exp(-limita(e.deltaY * (e.deltaMode ? 30 : 1), [-240, 240]) * 0.0018), { x: e.clientX - c.left, y: e.clientY - c.top });
    };
    el.addEventListener("wheel", roda, { passive: false });
    return () => el.removeEventListener("wheel", roda);
  }, [aproxima]);

  /* ---- Toque, mouse e caneta ---- */
  const posicao = (e: React.PointerEvent): Pt => {
    const c = svg.current!.getBoundingClientRect();
    return { x: e.clientX - c.left, y: e.clientY - c.top };
  };
  const Q = (p: Pt) => noQuadro(vista, tam, p);

  const aplica = (onde: Pt[], dedo: boolean) => {
    let a: Andamento & { pronto?: string; erro?: string } = andamento ?? { construcao: base, escolhidos: [] };
    for (const p of onde) {
      a = toca(a, ferramenta, Q(p), mesa(dedo), valorDado);
      if (a.pronto || a.erro) break;
    }
    if (a.pronto) return grava(a.construcao);
    setAviso(a.erro);
    setAndamento(a.escolhidos.length ? { construcao: a.construcao, escolhidos: a.escolhidos } : null);
  };

  const desce = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button > 0) return;
    // Quem usa mouse ou dedo não precisa do contorno de foco em volta do quadro inteiro
    svg.current?.setAttribute("data-apontador", "");
    svg.current?.focus({ preventScroll: true });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // O ponteiro já saiu
    }
    const p = posicao(e);
    dedos.current.set(e.pointerId, p);
    if (dedos.current.size === 2) {
      const [a, b] = [...dedos.current.values()];
      setArrastando(null);
      setSoltando(null);
      setCursor(null);
      gesto.current = { tipo: "pinca", dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, ancora: Q({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), vista };
      return;
    }
    if (dedos.current.size > 2) return;
    const alvo = ferramenta === "mover" || ferramenta === "apagar" ? acerta(base, formas, Q(p), mesa(e.pointerType === "touch"))?.id : undefined;
    gesto.current = { tipo: "toque", de: p, alvo };
  };

  const anda = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = posicao(e);
    const dedo = e.pointerType === "touch";
    if (!dedos.current.has(e.pointerId)) {
      if (!dedo && usada.pede.length) setCursor({ p, dedo });
      return;
    }
    dedos.current.set(e.pointerId, p);
    const atualGesto = gesto.current;
    if (atualGesto.tipo === "pinca") {
      const [a, b] = [...dedos.current.values()];
      if (!b) return;
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const esc = limita((atualGesto.vista.esc * Math.hypot(a.x - b.x, a.y - b.y)) / atualGesto.dist, ZOOM);
      setVista({ esc, cx: atualGesto.ancora.x - (m.x - tam.w / 2) / esc, cy: atualGesto.ancora.y + (m.y - tam.h / 2) / esc });
      return;
    }
    if (atualGesto.tipo === "toque" && Math.hypot(p.x - atualGesto.de.x, p.y - atualGesto.de.y) > (dedo ? 10 : 4)) {
      const alvo = atualGesto.alvo && base.find((q) => q.id === atualGesto.alvo);
      if (ferramenta === "mover" && alvo && seguram(base, alvo).length) {
        gesto.current = { tipo: "arrasto", de: atualGesto.de, alvo: alvo.id };
        setEscolhido(alvo.id);
      } else if (!usada.pede.length) gesto.current = { tipo: "vista", de: atualGesto.de, vista };
      else {
        setSoltando(atualGesto.de);
        setCursor({ p, dedo });
      }
    }
    const novo = gesto.current;
    if (novo.tipo === "arrasto") setArrastando(arrasta(base, novo.alvo, Q(novo.de), Q(p), mesa(dedo)));
    if (novo.tipo === "vista") setVista({ ...novo.vista, cx: novo.vista.cx - (p.x - novo.de.x) / novo.vista.esc, cy: novo.vista.cy + (p.y - novo.de.y) / novo.vista.esc });
  };

  const sobe = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dedos.current.delete(e.pointerId)) return;
    const fim = gesto.current;
    const dedo = e.pointerType === "touch";
    // Depois da pinça, o dedo que sobra não faz nada até sair
    gesto.current = { tipo: "nada" };
    setSoltando(null);
    if (dedo) setCursor(null);
    if (e.type === "pointercancel" || fim.tipo === "pinca" || dedos.current.size) return setArrastando(null);
    const p = posicao(e);
    if (fim.tipo === "arrasto") {
      grava(arrasta(base, fim.alvo, Q(fim.de), Q(p), mesa(dedo)));
      setArrastando(null);
    }
    if (fim.tipo !== "toque") return;
    if (ferramenta === "mover") setEscolhido(fim.alvo);
    else if (ferramenta === "apagar") {
      if (fim.alvo) grava(remove(base, fim.alvo));
    } else aplica(Math.hypot(p.x - fim.de.x, p.y - fim.de.y) > (dedo ? 14 : 8) ? [fim.de, p] : [fim.de], dedo);
  };

  const tecla = (e: React.KeyboardEvent) => {
    svg.current?.removeAttribute("data-apontador");
    const escrevendo = (e.target as HTMLElement).closest("input, select");
    if ((e.ctrlKey || e.metaKey) && !escrevendo && ["z", "y"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      return vai(e.key.toLowerCase() === "y" || e.shiftKey ? 1 : -1);
    }
    if (e.key === "Escape" && (andamento || ferramenta !== "mover" || escolhido || cheia)) {
      e.preventDefault();
      if (andamento) setAndamento(null);
      else if (ferramenta !== "mover") troca("mover");
      else if (escolhido) setEscolhido(undefined);
      else setCheia(false);
      return;
    }
    if (e.target !== svg.current) return;
    const seta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (seta) {
      e.preventDefault();
      const s = passoDaGrade(1 / vista.esc) * (e.shiftKey ? 0.1 : 1);
      if (passo) grava(empurra(base, passo.id, seta[0] * s, seta[1] * s, mesa(false)));
      else setVista((v) => ({ ...v, cx: v.cx + (seta[0] * 40) / v.esc, cy: v.cy + (seta[1] * 40) / v.esc }));
    }
    if ((e.key === "Delete" || e.key === "Backspace") && passo) {
      e.preventDefault();
      grava(remove(base, passo.id));
    }
    if (e.key === "+" || e.key === "=") aproxima(1.25);
    if (e.key === "-") aproxima(0.8);
  };

  /* ---- Prévia: o que o próximo toque faria ---- */
  const previa = useMemo(() => {
    if (!cursor || !usada.pede.length || !tam.w) return null;
    let a: Andamento & { pronto?: string; erro?: string } = andamento ?? { construcao: base, escolhidos: [] };
    for (const p of soltando ? [soltando, cursor.p] : [cursor.p]) {
      a = toca(a, ferramenta, noQuadro(vista, tam, p), mesa(cursor.dedo), valorDado);
      if (a.pronto || a.erro) break;
    }
    let { construcao } = a;
    // Com o polígono aberto, mostra o contorno que já existe
    if (ferramenta === "poligono" && !a.pronto && a.escolhidos.length > 1)
      a.escolhidos.slice(1).forEach((id, i) => (construcao = acrescenta(construcao, { tipo: "segmento", de: [a.escolhidos[i], id] }).construcao));
    const jaTem = new Set((andamento?.construcao ?? base).map((p) => p.id));
    const novos = construcao.filter((p) => !jaTem.has(p.id));
    return novos.length ? { construcao, formas: calcula(construcao), fantasmas: new Set(novos.map((p) => p.id)) } : null;
  }, [cursor, soltando, usada, ferramenta, andamento, base, vista, tam, mesa, valorDado]);

  const instrucao =
    aviso ??
    (usada.pede.length
      ? usada.pede[ferramenta === "poligono" ? 0 : (andamento?.escolhidos.length ?? 0)][1]
      : ferramenta === "apagar"
        ? "Toque no que quer apagar. O que depende dele sai junto."
        : passo
          ? descreve(atual, passo, medidas(formas))
          : base.length
            ? "Arraste os pontos para mexer na figura."
            : "Escolha uma ferramenta para começar.");

  const muda1 = (parte: Partial<Passo>) => passo && grava(muda(base, passo.id, parte));
  const posicaoDele = passo?.tipo === "ponto" ? { x: passo.x ?? 0, y: passo.y ?? 0 } : null;

  return (
    <div className={g.bancada} data-inteira={inteiro || undefined} data-cheia={cheia || undefined} data-geometria onKeyDown={tecla}>
      <div className={g.barra}>
        <div className={g.grupos} role="group" aria-label="Ferramentas">
          {["mover", "apagar"].map((id) => (
            <button key={id} type="button" aria-pressed={ferramenta === id} onClick={() => troca(id)}>
              <Icone nome={id} />
              <span>{FERRAMENTAS.find((f) => f.id === id)!.nome}</span>
            </button>
          ))}
          {GRUPOS.map((nome) => (
            <button key={nome} type="button" aria-pressed={usada.grupo === nome} onClick={() => usada.grupo !== nome && troca(FERRAMENTAS.find((f) => f.grupo === nome)!.id)}>
              {nome}
            </button>
          ))}
        </div>
        {!inteiro && (
          <div className={g.acoes}>
            <button type="button" className="at-ic" onClick={() => setCheia(!cheia)} title={cheia ? "Diminuir" : "Ocupar a tela"} aria-label={cheia ? "Diminuir" : "Ocupar a tela"}>
              <Icone nome={cheia ? "menor" : "cheia"} />
            </button>
            {onClose && (
              <button type="button" className="at-ic" onClick={onClose} title="Fechar a geometria" aria-label="Fechar a geometria">
                <Icone nome="fecha" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className={g.opcoes}>
        {usada.pede.length > 0 && (
          <>
            {FERRAMENTAS.filter((f) => f.grupo === usada.grupo).map((f) => (
              <button key={f.id} type="button" className={g.ferramenta} aria-pressed={f.id === ferramenta} onClick={() => troca(f.id)}>
                <Icone nome={f.id} />
                {f.nome}
              </button>
            ))}
            {ferramenta === "circuloRaio" && <CampoNumero rotulo="Raio" valor={raio} aoValer={setRaio} serve={(v) => v > 0} />}
            {ferramenta === "anguloDado" && <CampoNumero rotulo="Graus" valor={graus} aoValer={setGraus} serve={(v) => v !== 0 && Math.abs(v) < 360} />}
            {ferramenta === "ponto" && (
              <>
                <CampoNumero rotulo="x" valor={solto.x} aoValer={(x) => setSolto((s) => ({ ...s, x }))} />
                <CampoNumero rotulo="y" valor={solto.y} aoValer={(y) => setSolto((s) => ({ ...s, y }))} />
                <button type="button" className="at-texto" onClick={() => grava(acrescenta(base, { tipo: "ponto", de: [], ...solto }).construcao)}>
                  Pôr aqui
                </button>
              </>
            )}
          </>
        )}
        {ferramenta === "mover" && passo && (
          <>
            {temNome(passo) && <CampoNome key={passo.id} construcao={base} passo={passo} aoMudar={(nome) => muda1({ nome })} />}
            {posicaoDele && (
              <>
                <CampoNumero key={`x${passo.id}`} rotulo="x" valor={posicaoDele.x} aoValer={(x) => muda1({ x })} />
                <CampoNumero key={`y${passo.id}`} rotulo="y" valor={posicaoDele.y} aoValer={(y) => muda1({ y })} />
              </>
            )}
            {passo.tipo === "circuloRaio" && <CampoNumero key={`v${passo.id}`} rotulo="Raio" valor={passo.valor ?? 0} serve={(v) => v > 0} aoValer={(valor) => muda1({ valor })} />}
            {passo.tipo === "girado" && <CampoNumero key={`v${passo.id}`} rotulo="Graus" valor={passo.valor ?? 0} serve={(v) => v !== 0 && Math.abs(v) < 360} aoValer={(valor) => muda1({ valor })} />}
            <div className={g.papeis} role="group" aria-label={`O que é ${nomeDe(atual, passo.id)}`}>
              {PAPEIS.map(([papel, texto]) => (
                <button key={papel} type="button" data-papel={papel} aria-pressed={papelDe(passo) === papel} onClick={() => muda1({ papel })}>
                  {texto}
                </button>
              ))}
            </div>
            <button type="button" className="at-texto" onClick={() => grava(remove(base, passo.id))}>
              Apagar
            </button>
          </>
        )}
        {!usada.pede.length && !(ferramenta === "mover" && passo) && (
          <>
            <select
              className="at-entrada"
              aria-label="Começar de uma construção pronta"
              value=""
              onChange={(e) => {
                const nova = PRONTAS[Number(e.target.value)].construcao();
                troca("mover");
                grava(nova);
                setVista(enquadra(calcula(nova), tam));
              }}
            >
              <option value="" disabled>
                Começar de uma pronta
              </option>
              {PRONTAS.map((p, i) => (
                <option key={p.nome} value={i}>
                  {p.nome}
                </option>
              ))}
            </select>
            {base.length > 0 && (
              <button type="button" className="at-texto" onClick={() => grava([])}>
                Limpar o quadro
              </button>
            )}
          </>
        )}
      </div>

      <div className={g.meio}>
        <div className={g.quadro}>
          <svg
            ref={svg}
            tabIndex={0}
            role="application"
            aria-label="Quadro de geometria. Use as setas para mover o ponto escolhido e Delete para apagar."
            data-ferramenta={ferramenta}
            onPointerDown={desce}
            onPointerMove={anda}
            onPointerUp={sobe}
            onPointerCancel={sobe}
            onPointerLeave={() => !dedos.current.size && setCursor(null)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {tam.w > 0 && (
              <>
                {grade && <Grade vista={vista} tam={tam} />}
                <Desenho
                  construcao={previa?.construcao ?? atual}
                  formas={previa?.formas ?? formas}
                  fantasmas={previa?.fantasmas}
                  vista={vista}
                  tam={tam}
                  escolhidos={andamento?.escolhidos ?? (escolhido ? [escolhido] : [])}
                />
              </>
            )}
          </svg>
          <p className={g.instrucao} role="status" data-erro={Boolean(aviso) || undefined}>
            {instrucao}
          </p>
          <div className={g.historia}>
            <button type="button" className="at-ic" onClick={() => vai(-1)} disabled={!historia.i && !andamento} title="Desfazer" aria-label="Desfazer">
              <Icone nome="desfaz" />
            </button>
            <button type="button" className="at-ic" onClick={() => vai(1)} disabled={historia.i === historia.lista.length - 1 || Boolean(andamento)} title="Refazer" aria-label="Refazer">
              <Icone nome="refaz" />
            </button>
            <button type="button" className="at-ic" aria-pressed={passos} onClick={() => setPassos(!passos)} title="Passos da construção" aria-label="Passos da construção">
              <Icone nome="passos" />
            </button>
          </div>
          <div className={g.lente}>
            <button type="button" className="at-ic" onClick={() => aproxima(1.4)} title="Aproximar" aria-label="Aproximar">
              <Icone nome="mais" />
            </button>
            <button type="button" className="at-ic" onClick={() => aproxima(1 / 1.4)} title="Afastar" aria-label="Afastar">
              <Icone nome="menos" />
            </button>
            <button type="button" className="at-ic" onClick={() => setVista(enquadra(formas, tam))} title="Ver tudo" aria-label="Ver tudo">
              <Icone nome="enquadra" />
            </button>
            <button type="button" className="at-ic" aria-pressed={grade} onClick={() => setGrade(!grade)} title="Grade e eixos" aria-label="Grade e eixos">
              <Icone nome="grade" />
            </button>
            <button type="button" className="at-ic" aria-pressed={ima} onClick={() => setIma(!ima)} title="Ímã: os pontos encaixam na grade" aria-label="Ímã: os pontos encaixam na grade">
              <Icone nome="ima" />
            </button>
          </div>
        </div>

        {passos && (
          <div className={g.passos}>
            <h3>Passos da construção</h3>
            {atual.length === 0 ? (
              <p className="at-apoio">Nada construído ainda.</p>
            ) : (
              <ol>
                {atual.map((p) => (
                  <li key={p.id} data-papel={papelDe(p)}>
                    <button
                      type="button"
                      aria-pressed={p.id === escolhido}
                      onClick={() => {
                        troca("mover");
                        setEscolhido(p.id);
                      }}
                    >
                      {descreve(atual, p, medidas(formas))}
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <p className="at-apoio">
              Preto é o que foi dado, vermelho é o que se pede e azul é o que você descobriu.{" "}
              <a className="underline" href="https://www.geogebra.org/calculator" target="_blank" rel="noopener noreferrer">
                Para 3D ou gráficos, abrir o GeoGebra em outra aba
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

