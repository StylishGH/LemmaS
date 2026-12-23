"use client";

import { createPortal } from "react-dom";
import React, { useEffect, useState, useRef, useCallback } from "react";
import { BotaoNoite } from "@/components/atlas/BotaoNoite";
import { Agulha } from "@/components/atlas/resolver/Direcao";
import FloatingQuestionHUD, {
  QuestionData,
  DiscursiveEvaluationData,
} from "./FloatingQuestionHUD";
import type { CanvasDocument } from "@/lib/canvas-document";
import SpenSmartCanvas, { Stroke } from "@/components/lousa/SpenSmartCanvas";
import GeometricCompassBoard from "@/components/math/GeometricCompassBoard";
import f from "./foco.module.css";

const Icone = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

// Bloqueia scroll da página enquanto o modo foco estiver ativo
function useLockBodyScroll() {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
}
export type BancadaEngine = "spen-dual" | "geometria";

export interface ImmersiveFocusOverlayProps {
  question: QuestionData;
  currentIndex: number;
  totalQuestions: number;
  selectedAnswer?: string;
  onSelectAnswer?: (answer: string) => void;
  // Motor Ativo
  activeEngine: BancadaEngine;
  onChangeEngine: (engine: BancadaEngine) => void;
  // Navegação entre questões
  onNext?: () => void;
  onPrev?: () => void;
  // Lousa State
  lousaDocument: CanvasDocument;
  onLousaStrokesChange: (strokes: Stroke[]) => void;
  // Geometria State
  geometricCommands: string[];
  onGeometricCommandsChange: (cmds: string[]) => void;
  // Avaliação MathAI
  onEvaluateDiscursive: (tipo: "lousa" | "geometria", payload: { imagemBase64?: string; texto?: string }) => Promise<void>;
  isEvaluating: boolean;
  evaluationResult?: DiscursiveEvaluationData;
  onConfirmOcr?: (text: string) => Promise<void>;
  /** Sem dicas (no simulado), o botão não aparece. */
  socraticTutor?: React.ReactNode;
  /** Quanto a agulha da Direção já girou. */
  hintLevel?: number;
  // Questão de marcar, no treino
  onCheck?: () => void;
  isChecking?: boolean;
  checkError?: string;
  checkResult?: { acertou: boolean; gabarito: string };
  clock?: string;
  clockEnding?: boolean;
  hasBlockingModal?: boolean;
  onDismissModal?: () => void;
  isQuestionLocked?: boolean;
  // Ação de Sair
  onClose: () => void;
}

export default function ImmersiveFocusOverlay({
  question,
  currentIndex,
  totalQuestions,
  selectedAnswer,
  onSelectAnswer,
  activeEngine,
  onChangeEngine,
  onNext,
  onPrev,
  lousaDocument,
  onLousaStrokesChange,
  geometricCommands,
  onGeometricCommandsChange,
  onEvaluateDiscursive,
  isEvaluating,
  evaluationResult,
  onConfirmOcr,
  socraticTutor,
  hintLevel = 0,
  onCheck,
  isChecking,
  checkError,
  checkResult,
  clock,
  clockEnding,
  hasBlockingModal = false,
  onDismissModal,
  isQuestionLocked = false,
  onClose,
}: ImmersiveFocusOverlayProps) {
  const [showTutor, setShowTutor] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isBottomSheetLayout, setIsBottomSheetLayout] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const spenExportRef = useRef<(() => string | null) | null>(null);

  // Bug fix: bloqueia scroll da página por baixo do overlay
  useLockBodyScroll();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const bottomSheetQuery = window.matchMedia(
      "(max-width: 767px), (max-width: 1023px) and (orientation: portrait), (max-height: 599px)"
    );
    const update = () => setIsBottomSheetLayout(bottomSheetQuery.matches);
    update();
    bottomSheetQuery.addEventListener("change", update);
    return () => bottomSheetQuery.removeEventListener("change", update);
  }, []);

  // Fecha o modo imersivo via tecla Escape; navega com ← →
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
          target?.closest("input, textarea, select, [contenteditable='true'], [role='textbox']")) return;
      if (e.key === "Escape") {
        if (hasBlockingModal) {
          e.preventDefault();
          onDismissModal?.();
        } else if (showTutor) {
          setShowTutor(false);
        } else if (!document.fullscreenElement) {
          onClose();
        }
      } else if (e.key === "ArrowRight" && onNext && !hasBlockingModal) {
        e.preventDefault();
        onNext();
      } else if (e.key === "ArrowLeft" && onPrev && !hasBlockingModal) {
        e.preventDefault();
        onPrev();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onNext, onPrev, hasBlockingModal, onDismissModal, showTutor]);

  useEffect(() => {
    const updateFullscreen = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    updateFullscreen();
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  // O Tab fica dentro do modo foco: a página por baixo continua montada, mas ninguém a vê
  useEffect(() => {
    const quemAbriu = document.activeElement as HTMLElement | null;
    containerRef.current?.querySelector<HTMLElement>("[data-sair]")?.focus();
    return () => quemAbriu?.focus?.();
  }, []);
  useEffect(() => {
    if (hasBlockingModal) return;
    const prender = (e: KeyboardEvent) => {
      const caixa = containerRef.current;
      if (e.key !== "Tab" || !caixa || document.querySelector("dialog[open]")) return;
      const paradas = [...caixa.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea, [tabindex='0']")].filter(
        (el) => !el.hasAttribute("disabled") && el.tabIndex >= 0 && el.checkVisibility({ visibilityProperty: true }),
      );
      if (!paradas.length) return;
      const agora = document.activeElement as HTMLElement | null;
      const saindo = !caixa.contains(agora) || agora === (e.shiftKey ? paradas[0] : paradas[paradas.length - 1]);
      if (!saindo) return;
      e.preventDefault();
      paradas[e.shiftKey ? paradas.length - 1 : 0].focus();
    };
    window.addEventListener("keydown", prender);
    return () => window.removeEventListener("keydown", prender);
  }, [hasBlockingModal]);

  // Alterna tela cheia nativa do browser para tablets/iPads
  const toggleNativeFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, []);

  // Handler unificado de avaliação no HUD
  const handleEvaluateFromHUD = async () => {
    if (activeEngine === "spen-dual") {
      const b64 = spenExportRef.current ? spenExportRef.current() : null;
      await onEvaluateDiscursive("lousa", { imagemBase64: b64 || "" });
    } else if (activeEngine === "geometria") {
      const desc = geometricCommands.length > 0
        ? `Construção Euclidiana executada:\n${geometricCommands.join("\n")}`
        : "Construção Euclidiana vazia.";
      await onEvaluateDiscursive("geometria", { texto: desc });
    }
  };

  // Enquanto a caneta está encostada, o que flutua some. Vai por atributo para não renderizar no meio do traço.
  const inicioTraco = useRef<[number, number] | null>(null);
  const soltarTraco = () => {
    inicioTraco.current = null;
    containerRef.current?.removeAttribute("data-desenhando");
  };

  return createPortal(
    <div
      ref={containerRef}
      className={f.foco}
      role="dialog"
      aria-modal="true"
      aria-label="Modo foco"
      onPointerDownCapture={(e) => {
        if (e.target instanceof HTMLCanvasElement && !(e.target.closest("[data-geometria]"))) inicioTraco.current = [e.clientX, e.clientY];
      }}
      onPointerMoveCapture={(e) => {
        const p = inicioTraco.current;
        if (p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 4) containerRef.current?.setAttribute("data-desenhando", "");
      }}
      onPointerUpCapture={soltarTraco}
      onPointerCancelCapture={soltarTraco}
    >
      <div className={f.tela} data-geometria={activeEngine === "geometria" || undefined}>
        {activeEngine === "spen-dual" && (
          <SpenSmartCanvas
            key={`spen-focus-q${currentIndex}-${question.id}`}
            documentState={lousaDocument}
            onStrokesChange={onLousaStrokesChange}
            onEvaluateOcr={async (b64) => {
              await onEvaluateDiscursive("lousa", { imagemBase64: b64 });
            }}
            isEvaluating={isEvaluating}
            canvasHeightClass="flex-1 min-h-0"
            hideFooterEvaluate={true}
            showZoomControls={true}
            initialPages={2}
            exportCanvasRef={spenExportRef}
            floatingToolbar
          />
        )}

        {activeEngine === "geometria" && (
          <GeometricCompassBoard
            key={`geo-focus-q${currentIndex}-${question.id}`}
            initialCommands={geometricCommands}
            onCommandsChange={onGeometricCommandsChange}
            className="border-0"
            isFocusMode={true}
          />
        )}
      </div>

      <div className={`${f.topo} ${f.solto}`}>
        <button type="button" className={f.sair} data-sair onClick={onClose} title="Sair do modo foco (Esc)" aria-label="Sair do modo foco">
          <Icone d="M6 6l12 12M18 6L6 18" />
          <span>Sair</span>
        </button>
        <div className={`at-seg ${f.motor}`} role="group" aria-label="Onde resolver">
          <button type="button" aria-label="Lousa" aria-pressed={activeEngine === "spen-dual"} onClick={() => onChangeEngine("spen-dual")}>
            <span>Lousa</span>
            <Icone d="M4 20l1.200-4.800L16.500 3.900a1.800 1.800 0 0 1 2.600 0l1 1a1.800 1.800 0 0 1 0 2.600L8.800 18.800z" />
          </button>
          <button type="button" aria-label="Geometria" aria-pressed={activeEngine === "geometria"} onClick={() => onChangeEngine("geometria")}>
            <span>Geometria</span>
            <Icone d="M12 3v3M12 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM11 10L6 21M13 10l5 11M7.500 16.500c3 1.600 6 1.600 9 0" />
          </button>
        </div>
        {clock ? (
          <span className={f.relogio} role="timer" data-fim={clockEnding || undefined}>
            {clock}
          </span>
        ) : (
          <span className="ml-auto" />
        )}
        <button type="button" className={`at-ic ${f.cheia}`} onClick={toggleNativeFullscreen} aria-label={isNativeFullscreen ? "Sair da tela cheia" : "Tela cheia"} title={isNativeFullscreen ? "Sair da tela cheia" : "Tela cheia"}>
          <Icone d={isNativeFullscreen ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} />
        </button>
        <BotaoNoite />
        {socraticTutor && (
          <button type="button" className={f.abrirDirecao} onClick={() => setShowTutor((value) => !value)} aria-expanded={showTutor} aria-controls="focus-socratic-tutor">
            <Agulha nivel={hintLevel} />
            Direção
          </button>
        )}
      </div>

      <div className={`${f.area} ${f.solto}`} data-folha={showTutor || undefined}>
        <FloatingQuestionHUD
          question={question}
          currentIndex={currentIndex}
          totalQuestions={totalQuestions}
          selectedAnswer={selectedAnswer}
          onSelectAnswer={onSelectAnswer}
          onNext={onNext}
          onPrev={onPrev}
          onEvaluate={handleEvaluateFromHUD}
          isEvaluating={isEvaluating}
          evaluationResult={evaluationResult}
          onConfirmOcr={onConfirmOcr}
          onCheck={onCheck}
          isChecking={isChecking}
          checkError={checkError}
          checkResult={checkResult}
          compact={showTutor}
          minimizeWhenCompact={isBottomSheetLayout}
          isLocked={isQuestionLocked}
        />
      </div>

      {showTutor && socraticTutor && (
        <aside id="focus-socratic-tutor" aria-label="Direção" className={`${f.direcao} ${f.painel} ${f.solto}`}>
          <header>
            <h2>Direção</h2>
            <button type="button" className="at-ic" onClick={() => setShowTutor(false)} aria-label="Fechar as dicas">
              <Icone d="M6 6l12 12M18 6L6 18" />
            </button>
          </header>
          {socraticTutor}
        </aside>
      )}
    </div>,
    document.body
  );
}
