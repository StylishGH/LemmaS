// components/lousa/SpenSmartCanvas.tsx
"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useTheme } from "@/components/theme-provider";

import {
  createCanvasDocument, commitCanvas, undoCanvas, redoCanvas,
  remapCanvasColors, strokeIntersectsEraser, canvasContentSize,
  type CanvasDocument, type Point, type Stroke, type ToolType,
} from "@/lib/canvas-document";
import { buildSnappedLine, recognizeAndSnapShape, type RecognizedShapeKind } from "@/lib/canvas-shapes";
import l from "./lousa.module.css";
export type { Point, Stroke, ToolType } from "@/lib/canvas-document";

export interface SpenSmartCanvasProps {
  onEvaluateOcr: (imageBase64: string) => Promise<void>;
  isEvaluating?: boolean;
  initialStrokes?: Stroke[];
  documentState?: CanvasDocument;
  onStrokesChange?: (strokes: Stroke[]) => void;
  canvasHeightClass?: string;
  hideFooterEvaluate?: boolean;
  exportCanvasRef?: React.MutableRefObject<(() => string | null) | null>;
  showZoomControls?: boolean;
  initialPages?: number;
  /** Conferir é a ação principal da tela (questão discursiva). */
  primaryEvaluate?: boolean;
  /** No modo foco as ferramentas flutuam embaixo e a lousa ocupa a tela. */
  floatingToolbar?: boolean;
}

const MAX_CANVAS_LOGICAL_HEIGHT = 7200;

/** No iPhone e no iPad, um canvas com mais de 4096 x 4096 pixels no total fica em branco. */
const AREA_MAXIMA_APPLE = 4096 * 4096;
const ehAppleDeToque = () => /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const AUTO_EXPAND_EDGE_MARGIN = 140;

// Mesma ordem nas duas: ao trocar o tema, cada traço vira a cor de mesmo lugar.
const COLORS_DARK = [
  { name: "Giz branco", hex: "#EEF1F4" },
  { name: "Vermelho", hex: "#FF6A48" },
  { name: "Azul", hex: "#7FB0FF" },
  { name: "Verde", hex: "#4CD59A" },
  { name: "Roxo", hex: "#C99BFF" },
];

const COLORS_LIGHT = [
  { name: "Preto", hex: "#0B0E13" },
  { name: "Vermelho", hex: "#D62B06" },
  { name: "Azul", hex: "#1D4ED8" },
  { name: "Verde", hex: "#0B7A4B" },
  { name: "Roxo", hex: "#8A3FC4" },
];

const WIDTHS = [2, 4, 8, 14];
const NOMES_ESPESSURA = ["fina", "média", "grossa", "muito grossa"];

const Icone = ({ d, largura = 2 }: { d: string; largura?: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={largura} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

interface InkPresenter {
  updateInkTrailStartPoint(event: PointerEvent, style: { color: string; diameter: number }): void;
}
type InkNavigator = Navigator & {
  ink?: { requestPresenter(options: { presentationArea: HTMLCanvasElement }): Promise<InkPresenter> };
};

interface ActiveStrokeState {
  stroke: Stroke;
  lastMidX: number;
  lastMidY: number;
}

export const SpenSmartCanvas: React.FC<SpenSmartCanvasProps> = ({
  onEvaluateOcr,
  isEvaluating = false,
  initialStrokes,
  documentState,
  onStrokesChange,
  canvasHeightClass = "h-[420px]",
  hideFooterEvaluate = false,
  exportCanvasRef,
  showZoomControls = false,
  initialPages = 1,
  primaryEvaluate = false,
  floatingToolbar = false,
}) => {
  const { isLight } = useTheme();
  const COLORS = isLight ? COLORS_LIGHT : COLORS_DARK;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Camada 1: Traços consolidados (estática durante a escrita ativa)
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // Camada 2: Apenas o traço atual em movimento (incremental O(1) com curva Bézier)
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Contextos 2D cacheados em Ref para evitar overhead de getContext() em 120Hz/240Hz
  const baseCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const inkCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  // Delegated Ink Trails API (Chromium / Android SurfaceFlinger bypass)
  const inkPresenterRef = useRef<InkPresenter | null>(null);

  // Histórico mantido em Refs para ZERO re-renders do React durante a escrita
  const documentRef = useRef(documentState ?? createCanvasDocument(initialStrokes));
  const strokesRef = useRef(documentState?.strokes ?? initialStrokes ?? []);
  const eraserStartRef = useRef<Stroke[] | null>(null);
  const eraserPointRef = useRef<Point | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const activePointerIdRef = useRef<number | null>(null);
  const activeStrokeStateRef = useRef<ActiveStrokeState | null>(null);
  const dprRef = useRef<number>(1);
  const resizeCanvasRef = useRef<(() => void) | null>(null);
  const onStrokesChangeRef = useRef(onStrokesChange);
  useEffect(() => { onStrokesChangeRef.current = onStrokesChange; }, [onStrokesChange]);

  // Estados leves apenas para a barra de ferramentas
  const resolvedInitialPages = Math.max(1, initialPages, documentState?.settings.pageCount ?? 1);
  const [activeTool, setActiveTool] = useState<ToolType>(documentState?.settings.tool ?? "pen");
  const [colorIndex, setColorIndex] = useState(documentState?.settings.colorIndex ?? 0);
  const activeColor = COLORS[colorIndex].hex;
  const [activeWidth, setActiveWidth] = useState<number>(documentState?.settings.width ?? 2);
  const [stylusMode, setStylusMode] = useState<boolean>(documentState?.settings.stylusMode ?? false);
  const [autoShape, setAutoShape] = useState<boolean>(true);
  const [mais, setMais] = useState(false);
  const [shapeBadge, setShapeBadge] = useState<string | null>(null);
  const [zoom, setZoom] = useState(documentState?.settings.zoom ?? 1);
  const [pageCount, setPageCount] = useState<number>(resolvedInitialPages);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageHeight, setPageHeight] = useState<number>(0);
  const [baseSize, setBaseSize] = useState({ width: 0, height: 0 });
  const [strokeCount, setStrokeCount] = useState(documentState?.strokes.length ?? initialStrokes?.length ?? 0);

  const pageCountRef = useRef<number>(resolvedInitialPages);
  const pageHeightRef = useRef<number>(0);

  const [historyState, setHistoryState] = useState({
    undo: (documentState?.past.length ?? 0) > 0, redo: (documentState?.future.length ?? 0) > 0,
  });

  useEffect(() => {
    documentRef.current.settings = {
      ...documentRef.current.settings,
      tool: activeTool,
      colorIndex,
      width: activeWidth,
      stylusMode,
      zoom,
      pageCount,
    };
  }, [activeTool, colorIndex, activeWidth, stylusMode, zoom, pageCount]);

  // Refs sincronizadas para leitura instantânea nos listeners nativos
  const toolRef = useRef<ToolType>(activeTool);
  const colorRef = useRef<string>(activeColor);
  const widthRef = useRef<number>(activeWidth);
  const stylusModeRef = useRef<boolean>(stylusMode);
  const autoShapeRef = useRef<boolean>(autoShape);
  const holdTimerRef = useRef<number | null>(null);
  const badgeTimerRef = useRef<number | null>(null);
  const holdAnchorRef = useRef<Point | null>(null);
  const snappedLineAnchorRef = useRef<Point | null>(null);
  const shapeSnappedRef = useRef<boolean>(false);

  useEffect(() => {
    toolRef.current = activeTool;
  }, [activeTool]);
  useEffect(() => {
    colorRef.current = activeColor;
  }, [activeColor]);
  useEffect(() => {
    widthRef.current = activeWidth;
  }, [activeWidth]);
  useEffect(() => {
    stylusModeRef.current = stylusMode;
  }, [stylusMode]);
  useEffect(() => {
    autoShapeRef.current = autoShape;
  }, [autoShape]);

  // Inicializa a Ink API de traço delegado (hardware compositor) do navegador
  useEffect(() => {
    const ink = (navigator as InkNavigator).ink;
    const inkCanvas = inkCanvasRef.current;
    let cancelled = false;
    if (ink && inkCanvas) {
      ink.requestPresenter({ presentationArea: inkCanvas }).then(presenter => {
        if (!cancelled) inkPresenterRef.current = presenter;
      }).catch(() => {});
    }
    return () => { cancelled = true; inkPresenterRef.current = null; };
  }, []);

  // Publica somente operações concluídas. O pai guarda os pontos em ref, sem
  // renderizar a página a cada movimento. Abrir o Foco já recebe o último traço.
  const publishStrokes = useCallback((strokes: Stroke[]) => {
    documentRef.current.strokes = strokes;
    setStrokeCount(strokes.length);
    setHistoryState({ undo: documentRef.current.past.length > 0, redo: documentRef.current.future.length > 0 });
    onStrokesChangeRef.current?.(strokes);
  }, []);

  // Desenha um traço completo (usado APENAS ao finalizar o traço, na troca de tema ou no Undo/Redo)
  const drawFullStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: Stroke) => {
    const pts = stroke.points;
    if (pts.length === 0) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.globalAlpha = stroke.tool === "highlighter" ? 0.35 : 1.0;

    if (pts.length === 1) {
      ctx.beginPath();
      const r = stroke.baseWidth * (stroke.tool === "highlighter" ? 1 : Math.max(0.6, Math.min(1.4, pts[0].pressure * 1.2))) / 2;
      ctx.arc(pts[0].x, pts[0].y, Math.max(0.75, r), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (stroke.tool === "highlighter") {
      ctx.beginPath();
      ctx.lineWidth = stroke.baseWidth;
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        ctx.quadraticCurveTo(pts[i].x, pts[i].y,
          (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, Math.max(0.75,
        stroke.baseWidth * Math.max(0.6, Math.min(1.4, pts[0].pressure * 1.2)) / 2), 0, Math.PI * 2);
      ctx.fill();
      let mid = pts[0];
      for (let i = 1; i < pts.length; i++) {
        const previous = pts[i - 1];
        const point = pts[i];
        const nextMid = { x: (previous.x + point.x) / 2, y: (previous.y + point.y) / 2 };
        ctx.lineWidth = stroke.baseWidth * Math.max(0.6, Math.min(1.4, point.pressure * 1.2));
        ctx.beginPath();
        ctx.moveTo(mid.x, mid.y);
        ctx.quadraticCurveTo(previous.x, previous.y, nextMid.x, nextMid.y);
        ctx.stroke();
        mid = { ...point, ...nextMid };
      }
      ctx.beginPath();
      ctx.moveTo(mid.x, mid.y);
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
    }
    ctx.restore();
  }, []);

  // Redesenha o canvas base (SÓ roda em Undo, Redo, Clear ou quando a borracha apaga algo)
  const redrawBaseCanvas = useCallback(() => {
    const canvas = baseCanvasRef.current;
    if (!canvas) return;
    const ctx = baseCtxRef.current || canvas.getContext("2d");
    if (!ctx) return;
    const dpr = dprRef.current;
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    for (const stroke of strokesRef.current) {
      drawFullStroke(ctx, stroke);
    }
  }, [drawFullStroke]);

  // Ao mudar o tema, mantém a escolha da paleta e remapeia desenho e histórico.
  useEffect(() => {
    const fromColors = isLight ? COLORS_DARK : COLORS_LIGHT;
    const toColors = isLight ? COLORS_LIGHT : COLORS_DARK;

    const colorMap = new Map<string, string>();
    fromColors.forEach((c, i) => {
      if (toColors[i]) colorMap.set(c.hex.toUpperCase(), toColors[i].hex);
    });

    remapCanvasColors(documentRef.current, colorMap);
    strokesRef.current = documentRef.current.strokes;
    const active = activeStrokeStateRef.current?.stroke;
    if (active) active.color = colorMap.get(active.color.toUpperCase()) ?? active.color;
    redrawBaseCanvas();
    const inkCanvas = inkCanvasRef.current, inkCtx = inkCtxRef.current;
    if (inkCanvas && inkCtx && active) {
      inkCtx.clearRect(0, 0, inkCanvas.width / dprRef.current, inkCanvas.height / dprRef.current);
      drawFullStroke(inkCtx, active);
      inkCtx.strokeStyle = active.color;
      inkCtx.fillStyle = active.color;
    }
    onStrokesChangeRef.current?.(strokesRef.current);
  }, [isLight, redrawBaseCanvas, drawFullStroke]);

  // Inicializa o tamanho do Canvas e nunca encolhe o backing store durante aberturas de teclado virtual
  const maxLogicalSizeRef = useRef<{ width: number; height: number; zoom: number }>({
    width: 0,
    height: 0,
    zoom,
  });

  useEffect(() => {
    const viewport = viewportRef.current;
    const container = containerRef.current;
    const baseCanvas = baseCanvasRef.current;
    const inkCanvas = inkCanvasRef.current;
    if (!viewport || !container || !baseCanvas || !inkCanvas) return;

    if (maxLogicalSizeRef.current.zoom !== zoom) {
      maxLogicalSizeRef.current = { width: 0, height: 0, zoom };
    }

    const setupDimensions = () => {
      if (viewport.clientWidth <= 0 || viewport.clientHeight <= 0) return;
      const content = canvasContentSize(strokesRef.current);
      if (pageHeightRef.current === 0 || viewport.clientHeight > pageHeightRef.current) {
        pageHeightRef.current = Math.max(420, Math.round(viewport.clientHeight));
        setPageHeight(pageHeightRef.current);
      }
      const effectivePageHeight = pageHeightRef.current || Math.round(viewport.clientHeight / zoom);
      const neededContentPages = Math.max(1, Math.ceil(content.height / effectivePageHeight));
      if (neededContentPages > pageCountRef.current) {
        const cappedPages = Math.min(neededContentPages, Math.max(1, Math.floor(MAX_CANVAS_LOGICAL_HEIGHT / effectivePageHeight)));
        if (cappedPages > pageCountRef.current) {
          pageCountRef.current = cappedPages;
          setPageCount(cappedPages);
        }
      }
      const pagedHeight = effectivePageHeight * pageCountRef.current;
      const width = Math.max(maxLogicalSizeRef.current.width, viewport.clientWidth / zoom, content.width);
      const height = Math.min(
        MAX_CANVAS_LOGICAL_HEIGHT,
        Math.max(maxLogicalSizeRef.current.height, viewport.clientHeight / zoom, pagedHeight, content.height)
      );
      maxLogicalSizeRef.current = { width, height, zoom };
      container.style.width = `${width}px`;
      container.style.height = `${height}px`;
      setBaseSize(previous => previous.width === width && previous.height === height ? previous : { width, height });

      // Limita DPR em 2.0 no máximo para não sobrecarregar a GPU de tablets 3x/4x
      const dpr = Math.min(window.devicePixelRatio || 1, 2, ehAppleDeToque() ? Math.sqrt(AREA_MAXIMA_APPLE / (width * height)) * 0.999 : 2);
      const dprChanged = dpr !== dprRef.current;
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);

      const widthChanged = baseCanvas.width !== targetW;
      const heightChanged = baseCanvas.height !== targetH;

      if (widthChanged || heightChanged || dprChanged) {
        dprRef.current = dpr;
        baseCanvas.width = targetW;
        baseCanvas.height = targetH;
        inkCanvas.width = targetW;
        inkCanvas.height = targetH;

        const baseCtx = baseCanvas.getContext("2d");
        if (baseCtx) {
          baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          baseCtx.lineCap = "round";
          baseCtx.lineJoin = "round";
          baseCtxRef.current = baseCtx;
        }

        // No Android / Samsung One UI, 'desynchronized: true' em canvas transparente sobre DOM
        // entra em conflito com o SurfaceFlinger e causa stutter/drop de frames severo no navegador.
        // Em desktop, usamos desynchronized; no Android mobile/tablet, usamos sincronização com VSync estável.
        const isMobileOrSamsung =
          typeof navigator !== "undefined" &&
          (/Android/i.test(navigator.userAgent) ||
            /SamsungBrowser/i.test(navigator.userAgent));

        const inkCtx =
          inkCanvas.getContext("2d", {
            desynchronized: !isMobileOrSamsung,
            alpha: true,
          }) || inkCanvas.getContext("2d");

        if (inkCtx) {
          inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          inkCtx.lineCap = "round";
          inkCtx.lineJoin = "round";
          inkCtxRef.current = inkCtx;
        }

        redrawBaseCanvas();
        const active = activeStrokeStateRef.current?.stroke;
        if (inkCtx && active) {
          drawFullStroke(inkCtx, active);
          inkCtx.strokeStyle = active.color;
          inkCtx.fillStyle = active.color;
          inkCtx.globalAlpha = active.tool === "highlighter" ? 0.35 : 1;
        }
      }
    };

    resizeCanvasRef.current = setupDimensions;
    setupDimensions();
    const observer = new ResizeObserver(setupDimensions);
    observer.observe(viewport);
    window.addEventListener("resize", setupDimensions);
    return () => {
      observer.disconnect();
      resizeCanvasRef.current = null;
      window.removeEventListener("resize", setupDimensions);
    };
  }, [redrawBaseCanvas, drawFullStroke, zoom]);

  // Um gesto da borracha é uma única operação de histórico.
  const eraseStrokeAtPoints = useCallback((points: Point[]) => {
    const segments = points.map(point => {
      const previous = eraserPointRef.current ?? point;
      eraserPointRef.current = point;
      return { previous, point };
    });
    const remaining = strokesRef.current.filter(stroke =>
      !segments.some(({ previous, point }) => strokeIntersectsEraser(stroke, previous, point)));
    if (remaining.length !== strokesRef.current.length) {
      strokesRef.current = remaining;
      redrawBaseCanvas();
    }
  }, [redrawBaseCanvas]);

  // Listeners Nativos de Baixa Latência anexados diretamente ao elemento DOM
  useEffect(() => {
    const inkCanvas = inkCanvasRef.current;
    const baseCanvas = baseCanvasRef.current;
    if (!inkCanvas || !baseCanvas) return;
    const drawingDocument = documentRef.current;

    const SHAPE_LABELS: Record<RecognizedShapeKind, string> = {
      line: "Linha reta",
      circle: "Círculo",
      ellipse: "Elipse",
      triangle: "Triângulo",
      rectangle: "Retângulo",
      square: "Quadrado",
    };

    const clearHoldTimer = () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };

    const showShapeBadge = (kind: RecognizedShapeKind) => {
      setShapeBadge(SHAPE_LABELS[kind]);
      if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
      badgeTimerRef.current = window.setTimeout(() => {
        setShapeBadge(null);
        badgeTimerRef.current = null;
      }, 1400);
    };

    const scheduleHoldCheck = () => {
      clearHoldTimer();
      if (!autoShapeRef.current) return;
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        if (!isDrawingRef.current || shapeSnappedRef.current) return;
        const state = activeStrokeStateRef.current;
        if (!state) return;
        const recognized = recognizeAndSnapShape(state.stroke.points);
        if (!recognized) return;

        state.stroke.points = recognized.points;
        shapeSnappedRef.current = true;
        if (recognized.kind === "line" && recognized.anchorStart) {
          snappedLineAnchorRef.current = recognized.anchorStart;
        }
        const inkCtx = inkCtxRef.current;
        if (inkCtx) {
          const dpr = dprRef.current;
          inkCtx.clearRect(0, 0, inkCanvas.width / dpr, inkCanvas.height / dpr);
          drawFullStroke(inkCtx, state.stroke);
        }
        showShapeBadge(recognized.kind);
      }, 480);
    };

    const getPoint = (e: PointerEvent, rect: DOMRect): Point => ({
      x: Math.max(0, Math.min(rect.width / zoom, (e.clientX - rect.left) / zoom)),
      y: Math.max(0, Math.min(rect.height / zoom, (e.clientY - rect.top) / zoom)),
      pressure: e.pointerType === "pen" ? e.pressure || 0.7 : 0.7,
    });

    const onPointerDown = (e: PointerEvent) => {
      // Rejeição estrita de palma: se a caneta já estiver ativa na tela, ignora toque simultâneo
      if (e.pointerType === "touch" && isDrawingRef.current) {
        e.preventDefault();
        return;
      }
      // Se o usuário travou o modo stylus exclusivo pelo botão da UI, bloqueia toque
      if (e.pointerType === "touch" && stylusModeRef.current) {
        e.preventDefault();
        return;
      }
      if (activePointerIdRef.current !== null || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();

      activePointerIdRef.current = e.pointerId;
      try {
        inkCanvas.setPointerCapture(e.pointerId);
      } catch {}

      const pt = getPoint(e, inkCanvas.getBoundingClientRect());
      const isSpenEraser = e.button === 5 || (e.buttons & 32) !== 0;
      const effectiveTool: ToolType = isSpenEraser ? "stroke-eraser" : toolRef.current;
      isDrawingRef.current = true;

      if (effectiveTool === "stroke-eraser") {
        eraserStartRef.current = strokesRef.current;
        eraserPointRef.current = null;
        eraseStrokeAtPoints([pt]);
        return;
      }

      const inkCtx = inkCtxRef.current;
      const pressure = pt.pressure || 0.7;
      const baseWidth =
        effectiveTool === "highlighter"
          ? Math.max(14, widthRef.current * 3)
          : widthRef.current;
      const pressureFactor = effectiveTool === "highlighter" ? 1 : Math.max(0.6, Math.min(1.4, pressure * 1.2));

      if (inkCtx) {
        inkCtx.strokeStyle = colorRef.current;
        inkCtx.fillStyle = colorRef.current;
        inkCtx.globalAlpha = effectiveTool === "highlighter" ? 0.35 : 1.0;
        inkCtx.lineWidth = baseWidth * pressureFactor;
        inkCtx.beginPath();
        inkCtx.arc(pt.x, pt.y, Math.max(0.75, (baseWidth * pressureFactor) * 0.5), 0, Math.PI * 2);
        inkCtx.fill();
      }

      const newStroke: Stroke = {
        id: Math.random().toString(36).slice(2),
        tool: effectiveTool,
        color: colorRef.current,
        baseWidth,
        points: [pt],
      };

      activeStrokeStateRef.current = {
        stroke: newStroke,
        lastMidX: pt.x,
        lastMidY: pt.y,
      };
      snappedLineAnchorRef.current = null;
      shapeSnappedRef.current = false;
      holdAnchorRef.current = pt;
      scheduleHoldCheck();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDrawingRef.current || e.pointerId !== activePointerIdRef.current) return;
      if (e.pointerType === "touch" && stylusModeRef.current) return;
      e.preventDefault();

      const rect = inkCanvas.getBoundingClientRect();

      const samples = e.getCoalescedEvents?.();
      const coalesced = samples?.length ? samples : [e];

      if (eraserStartRef.current) {
        eraseStrokeAtPoints(coalesced.map(sample => getPoint(sample, rect)));
        return;
      }

      const state = activeStrokeStateRef.current;
      if (!state) return;
      const stroke = state.stroke;

      // Samsung Notes style: after snapping a straight line, dragging rotates/resizes it live.
      if (snappedLineAnchorRef.current) {
        const latest = getPoint(coalesced[coalesced.length - 1], rect);
        stroke.points = buildSnappedLine(snappedLineAnchorRef.current, latest);
        const inkCtx = inkCtxRef.current;
        if (inkCtx) {
          const dpr = dprRef.current;
          inkCtx.clearRect(0, 0, inkCanvas.width / dpr, inkCanvas.height / dpr);
          drawFullStroke(inkCtx, stroke);
        }
        return;
      }

      const pts = stroke.points;
      const inkCtx = inkCtxRef.current;

      for (let i = 0; i < coalesced.length; i++) {
        const pt = getPoint(coalesced[i], rect);
        const lastPt = pts[pts.length - 1];
        const dx = pt.x - lastPt.x;
        const dy = pt.y - lastPt.y;

        // Limiar sutil (0.5px) para capturar curvas precisas sem ruído
        if (dx * dx + dy * dy >= 0.25) {
          pts.push(pt);
          const anchor = holdAnchorRef.current;
          if (!anchor || Math.hypot(pt.x - anchor.x, pt.y - anchor.y) > 5) {
            holdAnchorRef.current = pt;
            scheduleHoldCheck();
          }

          if (stroke.tool === "highlighter") {
            // Renderizado uma vez após incorporar todas as amostras do evento.
          } else if (inkCtx) {
            const pressure = pt.pressure || 0.7;
            const pressureFactor = Math.max(0.6, Math.min(1.4, pressure * 1.2));
            inkCtx.lineWidth = stroke.baseWidth * pressureFactor;

            if (pts.length === 2) {
              const midX = (lastPt.x + pt.x) * 0.5;
              const midY = (lastPt.y + pt.y) * 0.5;
              inkCtx.beginPath();
              inkCtx.moveTo(lastPt.x, lastPt.y);
              inkCtx.lineTo(midX, midY);
              inkCtx.stroke();
              state.lastMidX = midX;
              state.lastMidY = midY;
            } else {
              const midX = (lastPt.x + pt.x) * 0.5;
              const midY = (lastPt.y + pt.y) * 0.5;
              inkCtx.beginPath();
              inkCtx.moveTo(state.lastMidX, state.lastMidY);
              inkCtx.quadraticCurveTo(lastPt.x, lastPt.y, midX, midY);
              inkCtx.stroke();
              state.lastMidX = midX;
              state.lastMidY = midY;
            }
          }
        }
      }

      if (stroke.tool === "highlighter" && inkCtx) {
        inkCtx.clearRect(0, 0, inkCanvas.width / dprRef.current, inkCanvas.height / dprRef.current);
        drawFullStroke(inkCtx, stroke);
      }

      // Delegated Ink Trail para o compositor nativo do Android / Windows
      if (inkPresenterRef.current) {
        try {
          const lastPoint = pts[pts.length - 1];
          inkPresenterRef.current.updateInkTrailStartPoint(e, {
            color: stroke.color,
            diameter: Math.max(2, stroke.baseWidth * (lastPoint.pressure || 0.7)),
          });
        } catch {}
      }
    };

    const onPointerUpOrCancel = (e: PointerEvent) => {
      if (e.pointerId !== activePointerIdRef.current) return;
      clearHoldTimer();
      holdAnchorRef.current = null;
      const wasSnapped = shapeSnappedRef.current;
      snappedLineAnchorRef.current = null;
      shapeSnappedRef.current = false;

      const state = activeStrokeStateRef.current;
      if (state && e.type === "pointerup" && !wasSnapped) {
        const endpoint = getPoint(e, inkCanvas.getBoundingClientRect());
        const last = state.stroke.points[state.stroke.points.length - 1];
        // pointerup pode trazer uma posição que não chegou em pointermove.
        if (endpoint.x !== last.x || endpoint.y !== last.y) {
          state.stroke.points.push({ ...endpoint, pressure: last.pressure });
        }
      }
      activeStrokeStateRef.current = null;
      isDrawingRef.current = false;
      activePointerIdRef.current = null;
      const eraserStart = eraserStartRef.current;
      if (eraserStart) {
        if (e.type === "pointerup") eraseStrokeAtPoints([getPoint(e, inkCanvas.getBoundingClientRect())]);
        if (strokesRef.current !== eraserStart) {
          commitCanvas(documentRef.current, strokesRef.current);
          publishStrokes(strokesRef.current);
        }
        eraserStartRef.current = null;
        eraserPointRef.current = null;
      }

      try {
        if (inkCanvas.hasPointerCapture(e.pointerId)) {
          inkCanvas.releasePointerCapture(e.pointerId);
        }
      } catch {}

      if (state && state.stroke.points.length > 0) {
        const finishedStroke = state.stroke;
        const inkCtx = inkCtxRef.current;
        const baseCtx = baseCtxRef.current || baseCanvas.getContext("2d");

        // Consolida no canvas base permanente e limpa o buffer volátil
        const dpr = dprRef.current;
        if (inkCtx) {
          inkCtx.clearRect(0, 0, inkCanvas.width / dpr, inkCanvas.height / dpr);
        }
        if (baseCtx) {
          drawFullStroke(baseCtx, finishedStroke);
        }

        commitCanvas(documentRef.current, [...strokesRef.current, finishedStroke]);
        strokesRef.current = documentRef.current.strokes;
        publishStrokes(strokesRef.current);

        // Expande automaticamente +1 página ao escrever perto da borda inferior
        const effectivePageH = pageHeightRef.current;
        if (effectivePageH > 0) {
          let maxStrokeY = 0;
          for (const pt of finishedStroke.points) {
            if (pt.y > maxStrokeY) maxStrokeY = pt.y;
          }
          const currentMaxH = maxLogicalSizeRef.current.height || effectivePageH * pageCountRef.current;
          const maxAllowedPages = Math.max(1, Math.floor(MAX_CANVAS_LOGICAL_HEIGHT / effectivePageH));
          if (
            maxStrokeY >= currentMaxH - AUTO_EXPAND_EDGE_MARGIN &&
            pageCountRef.current < maxAllowedPages
          ) {
            const nextPages = pageCountRef.current + 1;
            pageCountRef.current = nextPages;
            setPageCount(nextPages);
            resizeCanvasRef.current?.();
          }
        }
      }
    };

    inkCanvas.addEventListener("pointerdown", onPointerDown, { passive: false });
    inkCanvas.addEventListener("pointermove", onPointerMove, { passive: false });
    inkCanvas.addEventListener("pointerup", onPointerUpOrCancel, { passive: false });
    inkCanvas.addEventListener("pointercancel", onPointerUpOrCancel, { passive: false });
    inkCanvas.addEventListener("lostpointercapture", onPointerUpOrCancel, { passive: false });

    // Proteção de segurança caso o ponteiro saia da tela
    const onWindowPointerUp = (e: PointerEvent) => {
      if (isDrawingRef.current && activePointerIdRef.current === e.pointerId) {
        onPointerUpOrCancel(e);
      }
    };
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerUp);

    return () => {
      inkCanvas.removeEventListener("pointerdown", onPointerDown);
      inkCanvas.removeEventListener("pointermove", onPointerMove);
      inkCanvas.removeEventListener("pointerup", onPointerUpOrCancel);
      inkCanvas.removeEventListener("pointercancel", onPointerUpOrCancel);
      inkCanvas.removeEventListener("lostpointercapture", onPointerUpOrCancel);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
      const active = activeStrokeStateRef.current?.stroke;
      if (active) commitCanvas(drawingDocument, [...strokesRef.current, active]);
      else if (eraserStartRef.current && strokesRef.current !== eraserStartRef.current) {
        commitCanvas(drawingDocument, strokesRef.current);
      }
      activeStrokeStateRef.current = null;
      eraserStartRef.current = null;
      isDrawingRef.current = false;
      activePointerIdRef.current = null;
      clearHoldTimer();
      if (badgeTimerRef.current !== null) {
        window.clearTimeout(badgeTimerRef.current);
        badgeTimerRef.current = null;
      }
      holdAnchorRef.current = null;
      snappedLineAnchorRef.current = null;
      shapeSnappedRef.current = false;
    };
  }, [drawFullStroke, eraseStrokeAtPoints, publishStrokes, zoom]);

  const maxAllowedPages = pageHeight > 0 ? Math.max(1, Math.floor(MAX_CANVAS_LOGICAL_HEIGHT / pageHeight)) : 10;

  useEffect(() => {
    pageCountRef.current = pageCount;
    resizeCanvasRef.current?.();
  }, [pageCount]);

  const handleViewportScroll = useCallback(() => {
    const viewport = viewportRef.current;
    const h = pageHeightRef.current;
    if (!viewport || h <= 0) return;
    const pageSpan = h * zoom;
    const nextPage = Math.min(
      pageCountRef.current,
      Math.max(1, Math.floor((viewport.scrollTop + pageSpan * 0.35) / pageSpan) + 1)
    );
    setCurrentPage((prev) => (prev === nextPage ? prev : nextPage));
  }, [zoom]);

  const scrollByPage = useCallback((direction: -1 | 1) => {
    const viewport = viewportRef.current;
    const h = pageHeightRef.current || viewport?.clientHeight || 420;
    if (!viewport) return;
    const step = h * zoom;
    const targetTop = Math.max(0, Math.min(viewport.scrollHeight - viewport.clientHeight, viewport.scrollTop + direction * step));
    viewport.scrollTo({ top: targetTop, behavior: "smooth" });
  }, [zoom]);

  const handleAddPage = useCallback(() => {
    const h = pageHeightRef.current || viewportRef.current?.clientHeight || 420;
    const maxPages = Math.max(1, Math.floor(MAX_CANVAS_LOGICAL_HEIGHT / h));
    if (pageCountRef.current >= maxPages) return;
    const nextPages = pageCountRef.current + 1;
    pageCountRef.current = nextPages;
    setPageCount(nextPages);
    resizeCanvasRef.current?.();
    requestAnimationFrame(() => {
      const viewport = viewportRef.current;
      if (viewport) {
        viewport.scrollTo({ top: (nextPages - 1) * h * zoom, behavior: "smooth" });
      }
    });
  }, [zoom]);

  const handleUndo = useCallback(() => {
    if (isDrawingRef.current || !undoCanvas(documentRef.current)) return;
    strokesRef.current = documentRef.current.strokes;
    resizeCanvasRef.current?.();
    redrawBaseCanvas();
    publishStrokes(strokesRef.current);
  }, [redrawBaseCanvas, publishStrokes]);

  const handleRedo = useCallback(() => {
    if (isDrawingRef.current || !redoCanvas(documentRef.current)) return;
    strokesRef.current = documentRef.current.strokes;
    resizeCanvasRef.current?.();
    redrawBaseCanvas();
    publishStrokes(strokesRef.current);
  }, [redrawBaseCanvas, publishStrokes]);

  const handleClear = () => {
    if (isDrawingRef.current || strokesRef.current.length === 0) return;
    commitCanvas(documentRef.current, []);
    strokesRef.current = documentRef.current.strokes;
    const basePages = Math.max(1, initialPages);
    pageCountRef.current = basePages;
    setPageCount(basePages);
    setCurrentPage(1);
    maxLogicalSizeRef.current = { width: 0, height: 0, zoom };
    resizeCanvasRef.current?.();
    redrawBaseCanvas();
    publishStrokes(strokesRef.current);
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }
  };

  const getCanvasBase64 = useCallback((): string | null => {
    const baseCanvas = baseCanvasRef.current;
    if (!baseCanvas) return null;
    const exportCanvas = document.createElement("canvas");
    const content = canvasContentSize(strokesRef.current);
    const viewport = viewportRef.current;
    const minVisibleW = viewport && viewport.clientWidth > 0 ? Math.ceil(viewport.clientWidth / zoom) : baseCanvas.width / dprRef.current;
    const minVisibleH = viewport && viewport.clientHeight > 0 ? Math.ceil(viewport.clientHeight / zoom) : baseCanvas.height / dprRef.current;
    const width = strokesRef.current.length > 0
      ? Math.max(minVisibleW, content.width)
      : baseCanvas.width / dprRef.current;
    const height = strokesRef.current.length > 0
      ? Math.max(minVisibleH, content.height)
      : baseCanvas.height / dprRef.current;
    // Mantém todo o desenho sem perder nitidez com páginas vazias abaixo, limitando a 4096px por lado.
    const scale = Math.min(dprRef.current, 4096 / Math.max(width, height));
    exportCanvas.width = Math.ceil(width * scale);
    exportCanvas.height = Math.ceil(height * scale);
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = isLight ? "#FFFFFF" : "#0B0E13";
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.scale(scale, scale);
    for (const stroke of strokesRef.current) drawFullStroke(ctx, stroke);
    return exportCanvas.toDataURL("image/png");
  }, [isLight, drawFullStroke, zoom]);

  useEffect(() => {
    if (exportCanvasRef) {
      exportCanvasRef.current = getCanvasBase64;
      return () => { if (exportCanvasRef.current === getCanvasBase64) exportCanvasRef.current = null; };
    }
  }, [exportCanvasRef, getCanvasBase64]);

  const handleExportAndEvaluate = async () => {
    publishStrokes([...strokesRef.current]);
    const b64 = getCanvasBase64();
    if (b64) {
      await onEvaluateOcr(b64);
    }
  };

  const trocarFerramenta = (tool: ToolType) => {
    setActiveTool(tool);
    setMais(false);
  };

  const cores = COLORS.map((c, index) => (
    <button
      key={c.hex}
      type="button"
      className={l.cor}
      style={{ "--x": c.hex } as React.CSSProperties}
      aria-label={c.name}
      title={c.name}
      aria-pressed={colorIndex === index}
      onClick={() => {
        setColorIndex(index);
        if (activeTool === "stroke-eraser") setActiveTool("pen");
      }}
    >
      <i />
    </button>
  ));

  const espessuras = WIDTHS.map((w, i) => (
    <button
      key={w}
      type="button"
      className={l.traco}
      style={{ "--s": `${[4, 7, 11, 16][i]}px` } as React.CSSProperties}
      aria-label={`Espessura ${NOMES_ESPESSURA[i]}`}
      title={`Espessura ${NOMES_ESPESSURA[i]}`}
      aria-pressed={activeWidth === w}
      onClick={() => setActiveWidth(w)}
    >
      <i />
    </button>
  ));

  const paginas = (
    <>
      <button type="button" className="at-ic" onClick={() => scrollByPage(-1)} disabled={currentPage <= 1} title="Subir uma página" aria-label="Subir uma página">
        <Icone d="M6 15l6-6 6 6" />
      </button>
      <span title="Página da lousa">
        {currentPage} de {pageCount}
      </span>
      <button type="button" className="at-ic" onClick={() => scrollByPage(1)} disabled={currentPage >= pageCount} title="Descer uma página" aria-label="Descer uma página">
        <Icone d="M6 9l6 6 6-6" />
      </button>
      <button
        type="button"
        className="at-ic"
        onClick={handleAddPage}
        disabled={pageCount >= maxAllowedPages}
        title={pageCount >= maxAllowedPages ? "A lousa chegou ao tamanho máximo" : "Nova página"}
        aria-label="Nova página"
      >
        <Icone d="M6 3h8l5 5v13H6zM12.500 10.500v7M9 14h7" />
      </button>
    </>
  );

  return (
    <div
      tabIndex={0}
      aria-label="Lousa de rascunho"
      onKeyDown={e => {
        if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable='true']")) return;
        if (e.key === "Escape" && mais) {
          e.preventDefault();
          setMais(false);
          return;
        }
        if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          if (e.shiftKey) handleRedo(); else handleUndo();
        } else if (e.key.toLowerCase() === "y") {
          e.preventDefault();
          handleRedo();
        }
      }}
      className={l.lousa}
      data-solta={floatingToolbar || undefined}
    >
      <div className={l.barra} role="toolbar" aria-label="Ferramentas da lousa">
        <div className={l.grupo} role="group" aria-label="Ferramenta">
          <button type="button" className="at-ic" title="Caneta" aria-label="Caneta" aria-pressed={activeTool === "pen"} onClick={() => trocarFerramenta("pen")}>
            <Icone d="M4 20l1.200-4.800L16.500 3.900a1.800 1.800 0 0 1 2.600 0l1 1a1.800 1.800 0 0 1 0 2.600L8.800 18.800z" />
          </button>
          <button type="button" className="at-ic" title="Marcador" aria-label="Marcador" aria-pressed={activeTool === "highlighter"} onClick={() => trocarFerramenta("highlighter")}>
            <Icone d="M9 14l-2 4h5l2-2M9 14l7.500-9.500 4 3.300L14 16zM4 21.500h16" />
          </button>
          <button type="button" className="at-ic" title="Borracha" aria-label="Borracha" aria-pressed={activeTool === "stroke-eraser"} onClick={() => trocarFerramenta("stroke-eraser")}>
            <Icone d="M8.500 19.500L3.800 14.800a1.500 1.500 0 0 1 0-2.100l8.500-8.500a1.500 1.500 0 0 1 2.100 0l5.500 5.500a1.500 1.500 0 0 1 0 2.100l-7.700 7.700zM8 8.500l7.500 7.500M8.500 19.500H20" />
          </button>
        </div>

        <div className={`${l.grupo} ${l.larga460}`} role="group" aria-label="Cor">
          {cores}
        </div>
        <div className={`${l.grupo} ${l.larga640}`} role="group" aria-label="Espessura">
          {espessuras}
        </div>

        <div className={l.grupo}>
          <button type="button" className="at-ic" onClick={handleUndo} disabled={!historyState.undo} title="Desfazer" aria-label="Desfazer">
            <Icone d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3" />
          </button>
          <button type="button" className="at-ic" onClick={handleRedo} disabled={!historyState.redo} title="Refazer" aria-label="Refazer">
            <Icone d="M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3" />
          </button>
        </div>

        <div className={`${l.grupo} ${l.larga860}`} role="group" aria-label="Páginas da lousa">
          {paginas}
        </div>

        <div className={l.mais}>
          <button type="button" className="at-ic" aria-expanded={mais} aria-label="Mais opções da lousa" title="Mais opções" onClick={() => setMais((v) => !v)}>
            <span className={`${l.larga460} at-ic`}>
              <Icone d="M5 12h.01M12 12h.01M19 12h.01" largura={3.5} />
            </span>
            <i className={l.estreita460} style={{ "--x": activeColor } as React.CSSProperties} />
          </button>
          {mais && (
            <div className={l.caixa}>
              <div className={`${l.grupo} ${l.estreita460}`} role="group" aria-label="Cor">
                {cores}
              </div>
              <div className={`${l.grupo} ${l.estreita640}`} role="group" aria-label="Espessura">
                {espessuras}
              </div>
              <div className={`${l.grupo} ${l.estreita860}`} role="group" aria-label="Páginas da lousa">
                {paginas}
              </div>
              {showZoomControls && (
                <div className={l.grupo} role="group" aria-label="Zoom da lousa">
                  <button type="button" className="at-ic" onClick={() => setZoom(value => Math.max(0.5, Math.round((value - 0.1) * 10) / 10))} disabled={zoom <= 0.5} title="Diminuir zoom" aria-label="Diminuir zoom">
                    <Icone d="M5 12h14" />
                  </button>
                  <span>{Math.round(zoom * 100)}%</span>
                  <button type="button" className="at-ic" onClick={() => setZoom(value => Math.min(2, Math.round((value + 0.1) * 10) / 10))} disabled={zoom >= 2} title="Aumentar zoom" aria-label="Aumentar zoom">
                    <Icone d="M5 12h14M12 5v14" />
                  </button>
                  <button type="button" className="at-texto ml-3" title="Centralizar lousa" onClick={() => { setZoom(1); if (viewportRef.current) { viewportRef.current.scrollLeft = 0; viewportRef.current.scrollTop = 0; } }}>
                    Voltar ao início
                  </button>
                </div>
              )}
              <button type="button" className="at-opcao" aria-pressed={autoShape} onClick={() => setAutoShape((prev) => !prev)}>
                Acertar reta e círculo quando eu segurar o fim do traço
              </button>
              <button type="button" className="at-opcao" aria-pressed={stylusMode} onClick={() => setStylusMode((prev) => !prev)}>
                Só a caneta escreve, a mão não risca
              </button>
              <button
                type="button"
                className="at-texto"
                title="Limpar Lousa"
                disabled={strokeCount === 0}
                onClick={() => {
                  handleClear();
                  setMais(false);
                }}
              >
                Limpar a lousa
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Duas camadas de canvas, com touch-action: none estrito e isolamento de camada GPU */}
      <div ref={viewportRef} onScroll={handleViewportScroll} className={`${l.quadro} ${canvasHeightClass}`}>
        <div style={{ width: baseSize.width * zoom || "100%", height: baseSize.height * zoom || "100%" }} aria-hidden="true" />
        <div
          ref={containerRef}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: "top left",
            width: baseSize.width || "100%",
            height: baseSize.height || "100%",
          }}
          className={l.pontos}
        >
          {pageHeight > 0 &&
            Array.from({ length: pageCount - 1 }, (_, i) => {
              const dividerTop = (i + 1) * pageHeight;
              if (dividerTop >= (baseSize.height || Infinity)) return null;
              return (
                <div key={dividerTop} style={{ top: dividerTop }} className={l.pagina} aria-hidden="true">
                  <span>Página {i + 2}</span>
                </div>
              );
            })}
          <canvas
            ref={baseCanvasRef}
            style={{
              touchAction: "none",
              willChange: "transform",
              transform: "translateZ(0)",
            }}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />
          <canvas
            ref={inkCanvasRef}
            onContextMenu={(e) => e.preventDefault()}
            style={{
              touchAction: "none",
              willChange: "transform",
              transform: "translateZ(0)",
              WebkitUserSelect: "none",
              userSelect: "none",
            }}
            aria-label="Área de desenho"
            onPointerDown={() => {
              viewportRef.current?.parentElement?.focus({ preventScroll: true });
              setMais(false);
            }}
            className="absolute inset-0 h-full w-full cursor-crosshair"
          />
        </div>
      </div>

      {strokeCount === 0 && (
        <p className={l.convite} data-convite>
          <span>Comece por qualquer canto. A lousa abre espaço quando você escreve.</span>
        </p>
      )}
      {shapeBadge && (
        <p className={l.forma} role="status">
          {shapeBadge}
        </p>
      )}

      {!hideFooterEvaluate && (
        <div className={l.avaliar}>
          <button type="button" className={primaryEvaluate ? "at-botao" : "at-contorno"} disabled={isEvaluating || strokeCount === 0} onClick={handleExportAndEvaluate}>
            {isEvaluating ? "Lendo a sua letra…" : "Conferir minha resolução"}
          </button>
          <p>A MathAI Engine lê a sua letra e confere a conta passo a passo.</p>
        </div>
      )}
    </div>
  );
};

export default SpenSmartCanvas;
