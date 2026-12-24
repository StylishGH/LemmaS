"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Figura } from "@/components/atlas/Figura";
import { nomeDaProva } from "@/components/atlas/banco/FolhaQuestao";
import { Leitura, Trecho } from "@/components/atlas/resolver/Leitura";
import { OcrReview } from "@/components/avaliacao/OcrReview";
import { MathText } from "@/components/math/MathDisplay";
import { extrairEnunciadoEAlternativas, hasImageAlternatives } from "@/lib/math-parser";
import f from "./foco.module.css";

const VEREDITOS = {
  aprovado: { titulo: "Demonstração validada", ponto: "cheio" },
  parcial: { titulo: "Validação parcial", ponto: "meio" },
  sem_desenvolvimento: { titulo: "Falta mostrar o caminho", ponto: undefined },
  incorreto: { titulo: "Demonstração não validada", ponto: "vazado" },
} as const;

const Icone = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const QuestionMath = React.memo(MathText);

export interface QuestionData {
  id: number;
  enunciado: string;
  tipo?: string;
  gabarito?: string;
  banca?: string;
  ano?: number;
  materia?: string;
  topico?: string;
  figura_path?: string | null;
}

export interface DiscursiveEvaluationData {
  veredito: "aprovado" | "parcial" | "sem_desenvolvimento" | "incorreto";
  desenvolvimento_presente: boolean;
  resultado_final_correto: boolean;
  precisa_revisao_humana?: boolean;
  ocr_review_required?: boolean;
  transcricao_latex?: string;
  feedback_latex?: string;
  diagnostico?: string;
  etapas_corretas?: string[];
  erros_identificados?: string[];
  dica_proximo_passo?: string;
  modelo?: string;
  confianca?: number | string;
}

export interface FloatingQuestionHUDProps {
  question: QuestionData;
  currentIndex: number;
  totalQuestions: number;
  selectedAnswer?: string;
  onSelectAnswer?: (answer: string) => void;
  onNext?: () => void;
  onPrev?: () => void;
  onEvaluate?: () => void;
  isEvaluating?: boolean;
  evaluationResult?: DiscursiveEvaluationData;
  onConfirmOcr?: (text: string) => Promise<void>;
  // Questão de marcar, no treino
  onCheck?: () => void;
  isChecking?: boolean;
  checkError?: string;
  checkResult?: { acertou: boolean; gabarito: string };
  compact?: boolean;
  minimizeWhenCompact?: boolean;
  isLocked?: boolean;
}

type Lugar = { x: number; y: number; index: number };

/** Mantém a questão na área dela. Recolhida, ela também pode subir até a barra de cima. */
function limitar(hud: HTMLElement, area: Element, x: number, y: number) {
  const topo = hud.hasAttribute("data-recolhida") ? 11 - (area as HTMLElement).offsetTop : 0;
  return {
    x: Math.max(0, Math.min(area.clientWidth - hud.offsetWidth, x)),
    y: Math.max(topo, Math.min(area.clientHeight - Math.min(hud.offsetHeight, 60), y)),
  };
}

export default function FloatingQuestionHUD({
  question,
  currentIndex,
  totalQuestions,
  selectedAnswer,
  onSelectAnswer,
  onNext,
  onPrev,
  onEvaluate,
  isEvaluating = false,
  evaluationResult,
  onConfirmOcr,
  onCheck,
  isChecking = false,
  checkError,
  checkResult,
  compact = false,
  minimizeWhenCompact = false,
  isLocked = false,
}: FloatingQuestionHUDProps) {
  const [isMinimized, setIsMinimized] = useState(() => typeof window !== "undefined" && window.matchMedia(
    "(max-width: 767px), (max-width: 1023px) and (orientation: portrait), (max-height: 599px)"
  ).matches);
  const [isTranslucent, setIsTranslucent] = useState(false);

  // ── Drag ──────────────────────────────────────────────────────────────────
  // Aberta e recolhida guardam cada uma o seu lugar. Sem lugar guardado, a recolhida mora na barra de cima.
  const [aberta, setAberta] = useState<Lugar | null>(null);
  const [recolhida, setRecolhida] = useState<Lugar | null>(null);
  const position = isMinimized ? recolhida : aberta;
  const setPos = isMinimized ? setRecolhida : setAberta;
  const pos = position?.index === currentIndex ? position : null;
  useEffect(() => {
    if (compact && minimizeWhenCompact) setIsMinimized(true);
  }, [compact, minimizeWhenCompact]);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const hudRef = useRef<HTMLDivElement>(null);

  // Mantém a alça acessível após rotação da tela e expansão do painel.
  useEffect(() => {
    const hud = hudRef.current, parent = hud?.offsetParent;
    if (!hud || !parent) return;
    const observer = new ResizeObserver(() => setPos(previous => {
      if (!previous) return previous;
      const { x, y } = limitar(hud, parent, previous.x, previous.y);
      return x === previous.x && y === previous.y ? previous : { ...previous, x, y };
    }));
    observer.observe(parent);
    observer.observe(hud);
    return () => observer.disconnect();
  }, [setPos]);

  const onDragStart = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    // Não inicia drag quando o clique é num botão
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = hudRef.current?.getBoundingClientRect();
    const parent = hudRef.current?.offsetParent?.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: (rect?.left ?? 0) - (parent?.left ?? 0),
      origY: (rect?.top ?? 0) - (parent?.top ?? 0),
    };
  }, []);

  const onDragMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const hud = hudRef.current;
    const parent = hud?.offsetParent;
    if (!hud || !parent) return;
    setPos({
      index: currentIndex,
      ...limitar(hud, parent, dragRef.current.origX + dx, dragRef.current.origY + dy),
    });
  }, [currentIndex, setPos]);

  // Solta na barra de cima, a questão recolhida encaixa ao lado de Lousa e Geometria em vez de cobrir os botões
  const onDragEnd = useCallback(() => {
    dragRef.current = null;
    setRecolhida((lugar) => (lugar && lugar.y < 0 ? null : lugar));
  }, []);

  // Quando arrastado usa left/top; caso contrário cai no posicionamento padrão do CSS
  const posStyle: React.CSSProperties = pos
    ? { position: "absolute", left: pos.x, top: pos.y, right: "auto", maxHeight: `calc(100% - ${pos.y}px)` }
    : {};
  // ──────────────────────────────────────────────────────────────────────────

  const isQuestionDiscursiva = Boolean(
    question?.tipo?.toLowerCase() === "discursiva" ||
    question?.gabarito?.toLowerCase().includes("discursiv")
  );

  const { corpo, alternativas } = useMemo(() => extrairEnunciadoEAlternativas(
    question.enunciado, isQuestionDiscursiva
  ), [question.enunciado, isQuestionDiscursiva]);

  const hasAlternativas = Object.keys(alternativas).length > 0;
  const comImagens = hasImageAlternatives(alternativas);

  const moverComSetas = (e: React.KeyboardEvent) => {
    const passo = ({ ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] } as Record<string, number[]>)[e.key];
    const hud = hudRef.current;
    const parent = hud?.offsetParent;
    if (!passo || !hud || !parent) return;
    e.preventDefault();
    setPos({
      index: currentIndex,
      ...limitar(hud, parent, hud.offsetLeft + passo[0], hud.offsetTop + passo[1]),
    });
  };

  // Elemento raiz único: posição e arrasto continuam valendo recolhido ou aberto
  return (
    <section
      ref={hudRef}
      style={posStyle}
      className={`${f.questao} ${f.painel}`}
      aria-label="Questão"
      data-recolhida={isMinimized || undefined}
      data-aberta={!isMinimized || undefined}
      data-movida={Boolean(pos) || undefined}
      data-translucida={(isTranslucent && !isMinimized) || undefined}
    >
      <div className={f.cabeca} onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd}>
        <span className={`at-ic ${f.pega}`} role="button" tabIndex={0} title="Arrastar" aria-label="Mover a questão. Arraste ou use as setas do teclado." onKeyDown={moverComSetas}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M9 4.500a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM15 4.500a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM9 10.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM15 10.300a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM9 16.100a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM15 16.100a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400z" />
          </svg>
        </span>
        <b>{totalQuestions > 1 ? `Questão ${currentIndex + 1} de ${totalQuestions.toLocaleString("pt-BR")}` : "Questão"}</b>
        {!isMinimized && (
          <>
            {totalQuestions > 1 && (
              <>
                <button type="button" className="at-ic" onClick={onPrev} disabled={!onPrev || currentIndex === 0} title="Anterior (←)" aria-label="Questão anterior">
                  <Icone d="M15 5l-7 7 7 7" />
                </button>
                <button type="button" className="at-ic" onClick={onNext} disabled={!onNext || currentIndex >= totalQuestions - 1} title="Próxima (→)" aria-label="Próxima questão">
                  <Icone d="M9 5l7 7-7 7" />
                </button>
              </>
            )}
            <button type="button" className="at-ic" onClick={() => setIsTranslucent(!isTranslucent)} aria-pressed={isTranslucent} title="Translúcida" aria-label="Deixar a questão translúcida">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor" />
              </svg>
            </button>
          </>
        )}
        <button
          type="button"
          className="at-ic"
          onClick={() => setIsMinimized(!isMinimized)}
          aria-expanded={!isMinimized}
          title={isMinimized ? "Expandir" : "Minimizar"}
          aria-label={isMinimized ? "Abrir a questão" : "Recolher a questão"}
        >
          <Icone d={isMinimized ? "M6 9l6 6 6-6" : "M6 15l6-6 6 6"} />
        </button>
      </div>

      {!isMinimized && (
        <>
          <div className={f.corpo} key={question.id}>
            <div className={f.enunciado}>
              <QuestionMath text={corpo} />
            </div>
            {question.figura_path && !corpo.includes("![") && !comImagens && <Figura caminho={question.figura_path} className={f.figura} />}

            {hasAlternativas && (
              <div className={f.alternativas} role="group" aria-label="Alternativas">
                {Object.entries(alternativas).map(([letra, textoAlt]) => {
                  const marcada = selectedAnswer === letra;
                  const certa = checkResult?.gabarito?.trim().toUpperCase() === letra;
                  return (
                    <button
                      key={letra}
                      type="button"
                      aria-pressed={marcada}
                      data-certa={certa || undefined}
                      data-errada={(marcada && checkResult && !certa) || undefined}
                      disabled={isLocked}
                      onClick={() => onSelectAnswer?.(letra)}
                    >
                      <i>{letra}</i>
                      <QuestionMath text={textoAlt} />
                    </button>
                  );
                })}
              </div>
            )}

            <p className={f.fonte}>
              {nomeDaProva(question)}
              {isQuestionDiscursiva && ". Discursiva: a resolução acontece na lousa"}.
            </p>

            {evaluationResult?.ocr_review_required && onConfirmOcr && (
              <div className="mt-6">
                <OcrReview key={`${question.id}:${evaluationResult.transcricao_latex}`} transcription={evaluationResult.transcricao_latex || ""} pending={isEvaluating} onConfirm={onConfirmOcr} />
              </div>
            )}
            {evaluationResult?.precisa_revisao_humana && !evaluationResult.ocr_review_required && (
              <p className="at-aviso mt-5" data-erro role="status">
                Não deu para concluir a leitura. Seu rascunho está guardado: ajuste a conta e tente de novo.
              </p>
            )}
            {evaluationResult && !evaluationResult.precisa_revisao_humana && (
              <Leitura titulo={VEREDITOS[evaluationResult.veredito].titulo} ponto={VEREDITOS[evaluationResult.veredito].ponto} modelo={evaluationResult.modelo} confianca={evaluationResult.confianca}>
                <Trecho titulo="Parecer" texto={evaluationResult.feedback_latex || evaluationResult.diagnostico} />
                <Trecho titulo="Próximo passo" texto={evaluationResult.dica_proximo_passo} />
              </Leitura>
            )}
          </div>

          <div className={f.pe}>
            {checkResult && (
              <p role="status">
                <b>{checkResult.acertou ? "Certa." : "Ainda não."}</b>
                {!checkResult.acertou && (
                  <>
                    {" "}
                    O gabarito é <QuestionMath text={checkResult.gabarito} />.
                  </>
                )}
              </p>
            )}
            {checkError && <p role="alert">{checkError}</p>}
            {onCheck && (
              <button type="button" className="at-botao at-largo" onClick={onCheck} disabled={!selectedAnswer || isChecking}>
                {isChecking ? "Conferindo…" : "Conferir"}
              </button>
            )}
            {checkResult && onNext && (
              <button type="button" className="at-botao at-largo" onClick={onNext}>
                Próxima questão
              </button>
            )}
            {onEvaluate &&
              !isLocked &&
              (isQuestionDiscursiva ? (
                <button type="button" className="at-botao at-largo" onClick={onEvaluate} disabled={isEvaluating}>
                  {isEvaluating ? "Lendo a sua resolução…" : "Conferir minha resolução"}
                </button>
              ) : (
                <button type="button" className="at-texto" onClick={onEvaluate} disabled={isEvaluating}>
                  {isEvaluating ? "Lendo a sua conta…" : "Pedir para a IA ler a minha conta"}
                </button>
              ))}
            {isLocked && !checkResult && <p>Esta questão já foi encerrada.</p>}
          </div>
        </>
      )}
    </section>
  );
}
