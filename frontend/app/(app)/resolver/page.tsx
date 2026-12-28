"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback, Suspense } from "react";
import dynamic from "next/dynamic";
import { useSearchParams, useRouter } from "next/navigation";
import { extrairEnunciadoEAlternativas, hasImageAlternatives } from "@/lib/math-parser";
import { MathText } from "@/components/math/MathDisplay";
import { useUserProfile } from "@/lib/use-user";
import { obterFiltrosApiPerfil } from "@/lib/pedagogical-engine";
import { medir } from "@/lib/consentimento";
import { createClient } from "@/lib/supabase";
import { createCanvasDocument, type CanvasDocument } from "@/lib/canvas-document";
import type { Stroke } from "@/components/lousa/SpenSmartCanvas";
const SpenSmartCanvas = dynamic(() => import("@/components/lousa/SpenSmartCanvas"), {
  ssr: false,
});
import { ProsaLema } from "@/components/atlas/ProsaLema";
import { guardarGeometria, guardarLousa, guardarProgresso, lerGeometria, lerLousa, lerProgresso } from "@/lib/sessao-resolver";
const QuadroGeometria = dynamic(() => import("@/components/geometria/QuadroGeometria"), {
  ssr: false,
});
import { descreveTudo, textoDaConstrucao, type Construcao } from "@/lib/geometria";
import { calcula, medidas } from "@/lib/geometria-calculo";
const ImmersiveFocusOverlay = dynamic(
  () => import("@/components/bancada/ImmersiveFocusOverlay"),
  { ssr: false }
);
const ReportarQuestaoModal = dynamic(() => import("@/components/ReportarQuestaoModal"), {
  ssr: false,
});
const OcrReview = dynamic(
  () => import("@/components/avaliacao/OcrReview").then((m) => m.OcrReview),
  { ssr: false }
);
const QuestionDiscussion = dynamic(() => import("@/components/community/QuestionDiscussion"), {
  ssr: false,
});
import LemaBadge from "@/components/math/LemaBadge";
import { lemaConferido } from "@/lib/lemas";
import { limparResolucao, resolucaoEmPortugues } from "@/lib/resolucao-guardada";
import { AVISO_ANULADA, AVISO_SEM_GABARITO, foiAnulada, gabaritoParaMostrar, mesmaLetra, temComoCorrigir } from "@/lib/gabarito";
import { Dificuldade, nomeDaProva } from "@/components/atlas/banco/FolhaQuestao";
import { Alternativas } from "@/components/atlas/Alternativas";
import { Figura } from "@/components/atlas/Figura";
import { Janela } from "@/components/atlas/Janela";
import { ConfirmarDesistencia, ConfirmarEntrega, PedirLogin } from "@/components/atlas/resolver/Avisos";
import { Cartao, type LinhaCartao } from "@/components/atlas/resolver/Cartao";
import { Agulha, Direcao } from "@/components/atlas/resolver/Direcao";
import { DoisCaminhos, type RegistroCaminhos } from "@/components/atlas/resolver/DoisCaminhos";
import { Espera } from "@/components/atlas/resolver/Espera";
import { ContaDiverge, EscrevendoExplicacao, ExplicacaoNaoChegou, Leitura, LendoResolucao, SemGabarito, Trecho } from "@/components/atlas/resolver/Leitura";
import { Numeros, type EstadoNumero } from "@/components/atlas/resolver/Numeros";
import { Resultado, type ItemRevisao } from "@/components/atlas/resolver/Resultado";
import {
  quandoRevisar,
  tituloDaLeitura,
  type DiagnosticoIaResult,
  type Desfecho,
  type DiscursiveEvaluationResult,
  type FeedbackState,
  type Question,
  type SubmitResult,
} from "@/components/atlas/resolver/tipos";
import s from "@/components/atlas/resolver/resolver.module.css";

const VEREDITOS = {
  aprovado: { titulo: "Demonstração Validada", ponto: "cheio" },
  parcial: { titulo: "Validação Parcial", ponto: "meio" },
  incorreto: { titulo: "Demonstração Não Validada", ponto: "vazado" },
} as const;

/**
 * Detecta se o campo gabarito contém resíduos numéricos, hashes ou decimais espúrios
 * originados de importações de datasets (ex: 1.062887, hashes hexadecimais ou floats em questões discursivas).
 */
function isSpuriousGabarito(gabarito?: string | null, isDiscursiva: boolean = false): boolean {
  if (!gabarito || typeof gabarito !== "string") return true;
  const trimmed = gabarito.trim();
  if (!trimmed) return true;
  // Decimal puro com 3 ou mais casas decimais (artefatos de importação AoPS/Kaggle ex: 1.062887)
  if (/^\s*-?\d+\.\d{3,}\s*$/.test(trimmed)) return true;
  // Hashes hexadecimais ou IDs de dataset
  if (/^[a-fA-F0-9]{8,}$/.test(trimmed)) return true;
  // Em questões discursivas de demonstração geométrica, números decimais isolados sem texto explicativo
  if (isDiscursiva && /^\s*-?\d+(?:\.\d+)?\s*$/.test(trimmed)) return true;
  return false;
}

function resumirVereditoAprovado(feedback: string | null | undefined, temPassos: boolean): string {
  const clean = (feedback || "").trim();
  if (!clean || !temPassos) return clean;
  // Corta narrativas redundantes que repetem o passo a passo já listado em Passos Verificados
  const stepIntroRegex = /\s+(?:Primeiro,|Primeiramente,|Inicialmente,|No primeiro passo|Para isso,|Você partiu|Ele partiu|Ao expandir|Como a expressão)/i;
  const match = clean.match(stepIntroRegex);
  if (match && match.index && match.index >= 20) {
    const candidate = clean.slice(0, match.index).trim();
    const dollarCount = (candidate.match(/\$/g) || []).length;
    if (dollarCount % 2 === 0) {
      return candidate;
    }
  }
  return clean;
}

/** O que volta depois de uma recarga no meio da prova ou do treino. */
interface Progresso {
  modo: "active" | "result";
  answers: Record<number, string>;
  submitResults: Record<number, SubmitResult>;
  currentIndex: number;
  timeLeft: number;
  justificativas: Record<number, string>;
  hint5Used: Record<number, boolean>;
  hintLevels: Record<number, number>;
  hints: Record<number, string>;
  hintsHistory: Record<number, Array<{ nivel: number; dica: string; modelo?: string; confianca?: number }>>;
  marcadas: number[];
  respondidas: number[];
  naoSalva?: boolean;
  /** Hora em que a prova acaba, em milissegundos. O relógio segue correndo com a página fechada, como numa prova. */
  fim?: number | null;
  pareceres?: Record<number, DiscursiveEvaluationResult>;
  diagnosticos?: Record<number, DiagnosticoIaResult>;
}

const ehDiscursivaNoBanco = (q?: Question) => q?.tipo?.toLowerCase() === "discursiva";

const SEM_GUARDAR = "Esta questão ainda não entrou no seu histórico. Confira a internet, recarregue a página e responda de novo.";

function ResolverContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryId = searchParams.get("id");
  const sessionQuery = searchParams.get("session"); // "simulado" ou "treino"
  const modeQuery = searchParams.get("mode"); // "treino"

  const { profile, isAuthenticated, loading: userLoading } = useUserProfile();
  const supabase = useMemo(() => createClient(), []);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [mostrarCartao, setMostrarCartao] = useState(false);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modos de Sessão
  const [sessionType, setSessionType] = useState<"simulado" | "treino">("simulado");
  const [sessionMode, setSessionMode] = useState<"standby" | "active" | "result">("standby");
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitResults, setSubmitResults] = useState<Record<number, SubmitResult>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  // Resposta ou prova que o servidor não guardou: sem isto, o clique some e a pessoa acha que contou
  const [errosDeEnvio, setErrosDeEnvio] = useState<Record<number, string>>({});
  const [cacheCaminhos, setCacheCaminhos] = useState<Record<number, RegistroCaminhos>>({});
  const [provaNaoSalva, setProvaNaoSalva] = useState(false);
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());
  const [jumpValue, setJumpValue] = useState("");

  // Paginação sob demanda de 100 em 100 no Modo Treino Livre
  const [totalCount, setTotalCount] = useState<number>(0);
  const [treinoFilters, setTreinoFilters] = useState<any>(null);
  const [loadedPages, setLoadedPages] = useState<Set<number>>(new Set());
  const [loadingChunk, setLoadingChunk] = useState<boolean>(false);
  const [answeredIndices, setAnsweredIndices] = useState<Set<number>>(new Set());
  const windowSize = 20;
  const sessionGenerationRef = useRef(0);

  const profileStandbyDescricao = useMemo(
    () => (profile ? obterFiltrosApiPerfil(profile).origemDescricao : null),
    [profile]
  );

  // Cronômetro
  const [totalTimeInitial, setTotalTimeInitial] = useState(45 * 60);
  const [timeLeft, setTimeLeft] = useState(45 * 60);
  const fimDaProva = useRef<number | null>(null);
  const entregando = useRef(false);

  // Metacognição, Dedução digitada & Rascunho (Modo Treino)
  const [estrategias, setEstrategias] = useState<Record<number, string>>({});
  const [confianca, setConfianca] = useState<Record<number, number>>({});
  const [justificativas, setJustificativas] = useState<Record<number, string>>({});
  const [showRascunho, setShowRascunho] = useState(false);
  const [bancadaModo, setBancadaModo] = useState<"lousa" | "geometria" | "texto" | null>(null);
  
  // Dicas Socráticas (Modo Treino com 5 Níveis Pedagógicos por Questão)
  const [hintLevels, setHintLevels] = useState<Record<number, number>>({});
  const [hint5Used, setHint5Used] = useState<Record<number, boolean>>({});
  const [showHint5ConfirmModal, setShowHint5ConfirmModal] = useState<boolean>(false);
  const [hints, setHints] = useState<Record<number, string>>({});
  const [hintsHistory, setHintsHistory] = useState<Record<number, Array<{ nivel: number; dica: string; modelo?: string; confianca?: number }>>>({});
  const [hintMeta, setHintMeta] = useState<Record<number, { modelo?: string; confianca?: number }>>({});
  const [loadingHint, setLoadingHint] = useState<boolean>(false);
  const [hintError, setHintError] = useState<string | null>(null);

  // Armazenamento em Ref para ZERO re-renders do componente pai (3600+ linhas) durante a escrita ativa
  const lousaDocumentsRef = useRef<Record<number, CanvasDocument>>({});
  /** Identidade do treino ou simulado aberto; null na questão avulsa. */
  const sessaoRef = useRef<string | null>(null);
  const getLousaDocument = (index: number) => {
    const aberto = lousaDocumentsRef.current[index];
    if (aberto) return aberto;
    const guardada = lerLousa(sessaoRef.current ?? "avulsa", questions[index]?.id);
    const novo = createCanvasDocument(guardada?.tracos);
    if (guardada?.paginas) novo.settings.pageCount = guardada.paginas;
    return (lousaDocumentsRef.current[index] = novo);
  };

  const geometriaRef = useRef<Record<number, Construcao>>({});
  const getGeometria = (index: number) => (geometriaRef.current[index] ??= lerGeometria(sessaoRef.current ?? "avulsa", questions[index]?.id));
  /** O que a pessoa construiu, em frases, para a IA conferir. Vazio se não há nada no quadro. */
  const fraseDaGeometria = (index: number) => {
    const construcao = getGeometria(index);
    return construcao.length ? textoDaConstrucao(descreveTudo(construcao, medidas(calcula(construcao)))) : "";
  };

  const abrirSessao = (sessao: string | null) => {
    if (sessaoRef.current !== sessao) {
      lousaDocumentsRef.current = {};
      geometriaRef.current = {};
    }
    sessaoRef.current = sessao;
    const salvo = sessao ? lerProgresso<Progresso>(sessao) : null;
    fimDaProva.current = salvo?.fim ?? null;
    if (!salvo) return false;
    setAnswers(salvo.answers);
    setSubmitResults(salvo.submitResults);
    setCurrentIndex(salvo.currentIndex);
    setTimeLeft(salvo.modo === "active" && salvo.fim ? Math.max(0, Math.ceil((salvo.fim - Date.now()) / 1000)) : salvo.timeLeft);
    setJustificativas(salvo.justificativas);
    setHint5Used(salvo.hint5Used);
    setHintLevels(salvo.hintLevels);
    setHints(salvo.hints);
    setHintsHistory(salvo.hintsHistory);
    setBookmarks(new Set(salvo.marcadas));
    setAnsweredIndices(new Set(salvo.respondidas));
    setSessionMode(salvo.modo);
    setProvaNaoSalva(Boolean(salvo.naoSalva));
    setDiscursiveEvaluations(salvo.pareceres ?? {});
    setDiagnosticosIa(salvo.diagnosticos ?? {});
    return true;
  };

  // Diagnóstico Multimodal & MathAI Engine
  const [imageFiles, setImageFiles] = useState<Record<number, string>>({});
  const [diagnosticosIa, setDiagnosticosIa] = useState<Record<number, DiagnosticoIaResult>>({});
  const [loadingIa, setLoadingIa] = useState<boolean>(false);

  // Feedback do Aluno (calibração por questão)
  const [feedbacks, setFeedbacks] = useState<Record<number, FeedbackState>>({});

  // Pós-Simulado: Revisão Detalhada com IA
  const [reviewFilter, setReviewFilter] = useState<"todas" | "acertos" | "erros" | "em_branco">("todas");
  const [expandedReviewId, setExpandedReviewId] = useState<number | null>(null);
  const [resolucoesIa, setResolucoesIa] = useState<Record<number, DiagnosticoIaResult>>({});
  const [loadingResolucaoIa, setLoadingResolucaoIa] = useState<Record<number, boolean>>({});
  const [semExplicacao, setSemExplicacao] = useState<Record<number, boolean>>({});

  // Avaliação Discursiva da MathAI Engine & Ativação de Bancada
  const [discursiveEvaluations, setDiscursiveEvaluations] = useState<Record<number, DiscursiveEvaluationResult>>({});
  const ocrEvidence = useRef<Record<number, { origem: "lousa" | "geometria" | "texto"; texto: string; imagemBase64?: string }>>({});
  const [loadingDiscursive, setLoadingDiscursive] = useState<boolean>(false);
  const [lousaHasStrokes, setLousaHasStrokes] = useState<Record<number, boolean>>({});
  const [modoFocoAtivo, setModoFocoAtivo] = useState<boolean>(false);
  const [naoAbriu, setNaoAbriu] = useState<string>();
  // O botão Conferir some quando a resposta chega: o foco vai para o resultado, não para o topo da página
  const acabouDeConferir = useRef(false);
  const focarResultado = (titulo: HTMLHeadingElement | null) => {
    if (!titulo || !acabouDeConferir.current) return;
    acabouDeConferir.current = false;
    titulo.focus({ preventScroll: true });
  };
  const bancadaRef = React.useRef<HTMLDivElement>(null);

  const handleLousaStrokesChange = useCallback((strokes: Stroke[]) => {
    const hasStrokes = strokes.length > 0;
    setLousaHasStrokes((prev) =>
      prev[currentIndex] === hasStrokes
        ? prev
        : { ...prev, [currentIndex]: hasStrokes }
    );
    const questao = questions[currentIndex]?.id;
    if (questao !== undefined) {
      guardarLousa(sessaoRef.current ?? "avulsa", questao, { tracos: strokes, paginas: lousaDocumentsRef.current[currentIndex]?.settings.pageCount });
    }
  }, [currentIndex, questions]);

  const handleGeometriaChange = useCallback((construcao: Construcao) => {
    geometriaRef.current[currentIndex] = construcao;
    const questao = questions[currentIndex]?.id;
    if (questao !== undefined) guardarGeometria(sessaoRef.current ?? "avulsa", questao, construcao);
  }, [currentIndex, questions]);

  // Ativação e Rolagem Suave até a Bancada de Resolução (desktop e celular)
  const ativarEIrParaBancada = (modo: "lousa" | "geometria" | "texto") => {
    setBancadaModo(modo);
    setTimeout(() => {
      if (bancadaRef.current) {
        bancadaRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 120);
  };

  // Carregamento de Questões baseado em queryId ou sessão
  useEffect(() => {
    let ignore = false;
    sessionGenerationRef.current += 1;
    setLoading(true);
    setNaoAbriu(undefined);

    const carregarSessao = async () => {
      try {
        // CASO 1: Questão Avulsa por ID (?id=123)
        if (queryId) {
          const res = await fetch(`/api/questions/${queryId}`);
          const data = await res.json();
          if (!ignore && data && !data.error) {
            const { corpo, alternativas } = extrairEnunciadoEAlternativas(data.enunciado);
            abrirSessao(null);
            setQuestions([{ ...data, enunciado_limpo: corpo, alternativas }]);
            setTotalCount(1);
            const nextSessionType =
              modeQuery === "simulado" || sessionQuery === "simulado" ? "simulado" : "treino";
            setSessionType(nextSessionType);
            setSessionMode("active");
            setTotalTimeInitial(nextSessionType === "simulado" ? 30 * 60 : 0);
            setTimeLeft(nextSessionType === "simulado" ? 30 * 60 : 0);
          } else if (!ignore) {
            setNaoAbriu(res.status === 404 ? `A questão ${queryId} não existe no banco.` : `A questão ${queryId} não abriu agora. Recarregue a página ou escolha outra.`);
          }
          return;
        }

        // CASO 2: Sessão de Simulado Customizado (?session=simulado)
        if (sessionQuery === "simulado" && typeof window !== "undefined") {
          const stored = sessionStorage.getItem("lemmas_active_simulado");
          if (stored) {
            const config = JSON.parse(stored);
            if (config.ids && config.ids.length > 0) {
              const res = await fetch("/api/questions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: config.ids }),
              });
              const data = await res.json();
              if (ignore) return;
              if (data.questoes && data.questoes.length > 0) {
                const parsedList = data.questoes.map((q: any) => {
                  const { corpo, alternativas } = extrairEnunciadoEAlternativas(q.enunciado);
                  return { ...q, enunciado_limpo: corpo, alternativas };
                });
                setQuestions(parsedList);
                setTotalCount(parsedList.length);
                setSessionType("simulado");
                setSessionMode("active");
                const totalSec = config.tempoTotalSegundos || 60 * 60;
                setTotalTimeInitial(totalSec);
                setTimeLeft(totalSec);
                abrirSessao(config.simuladoId ? `simulado-${config.simuladoId}` : null);
                return;
              }
            }
          }
        }

        // CASO 3: Sessão de Treino Livre (?session=treino)
        if (sessionQuery === "treino") {
          let config: any = null;
          if (typeof window !== "undefined") {
            const stored = sessionStorage.getItem("lemmas_active_treino");
            if (stored) {
              try { config = JSON.parse(stored); } catch (e) {}
            }
          }

          // Se forem IDs específicos selecionados manualmente
          if (config && config.ids && config.ids.length > 0) {
            const selectedSessionGeneration = ++sessionGenerationRef.current;
            setTreinoFilters(null);
            setLoadedPages(new Set());
            setCurrentIndex(0);

            const res = await fetch("/api/questions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ids: config.ids }),
            });
            const data = await res.json();
            if (
              !ignore &&
              selectedSessionGeneration === sessionGenerationRef.current &&
              data.questoes &&
              data.questoes.length > 0
            ) {
              sessionGenerationRef.current += 1;
              const parsedList = data.questoes.map((q: any) => {
                const { corpo, alternativas } = extrairEnunciadoEAlternativas(q.enunciado);
                return { ...q, enunciado_limpo: corpo, alternativas };
              });
              // A API devolve por qualidade; a revisão do painel segue a ordem do mapa.
              if (config.manterOrdem) {
                parsedList.sort((a: any, b: any) => config.ids.indexOf(a.id) - config.ids.indexOf(b.id));
              }
              setQuestions(parsedList);
              setTotalCount(parsedList.length);
              setSessionType("treino");
              setSessionMode("active");
              setTotalTimeInitial(0);
              setTimeLeft(0);
              abrirSessao(config.inicio ? `treino-${config.inicio}` : null);
              return;
            }

            if (!ignore && selectedSessionGeneration === sessionGenerationRef.current) {
              sessionGenerationRef.current += 1;
              console.error("Nenhuma questão encontrada para os IDs selecionados:", config.ids);
              setQuestions([]);
              setTotalCount(0);
              setSessionType("treino");
              setSessionMode("active");
              return;
            }
            return;
          }

          // Treino Livre com filtros ou acervo completo (sob demanda de 100 em 100)
          const targetFilters = config?.filters || {};
          const urlTotal = typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("total")
            : null;
          const parsedUrlTotal = urlTotal ? parseInt(urlTotal, 10) : 0;
          const targetTotal = config?.totalQuestoes || (parsedUrlTotal > 0 ? parsedUrlTotal : 20803);

          setTreinoFilters(targetFilters);
          setTotalCount(targetTotal);
          setSessionType("treino");
          setSessionMode("active");
          setTotalTimeInitial(0);
          setTimeLeft(0);

          // Carrega o primeiro lote (página 1, 100 questões)
          const res = await fetch("/api/questions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ filters: targetFilters, limit: 100, page: 1 }),
          });
          const data = await res.json();
          if (ignore) return;
          if (data.questoes && data.questoes.length > 0) {
            const realTotal = data.total || targetTotal;
            setTotalCount(realTotal);
            const parsedList = data.questoes.map((q: any) => {
              const { corpo, alternativas } = extrairEnunciadoEAlternativas(q.enunciado);
              return { ...q, enunciado_limpo: corpo, alternativas };
            });
            const initialArr = new Array(realTotal);
            parsedList.forEach((q: any, i: number) => {
              initialArr[i] = q;
            });
            setQuestions(initialArr);
            setLoadedPages(new Set([1]));
            abrirSessao(config?.inicio ? `treino-${config.inicio}` : null);
            return;
          }
        }

        // CASO 4: Fallback Padrão (Standby com 5 questões personalizadas para o perfil)
        // Mostra a tela de escolha imediatamente sem bloquear no fetch das 5 questões de fundo
        if (ignore) return;
        setSessionMode("standby");
        setLoading(false);

        const profileFilters = obterFiltrosApiPerfil(profile);
        const hasCustomFilters = !!(
          (profileFilters.materia && profileFilters.materia.length > 0) ||
          (profileFilters.banca && profileFilters.banca.length > 0) ||
          profileFilters.categoria_banca
        );

        let data: any = null;
        if (hasCustomFilters) {
          try {
            const resCustom = await fetch("/api/questions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                filters: profileFilters,
                limit: 5,
                shuffle: true,
              }),
            });
            if (resCustom.ok) {
              data = await resCustom.json();
            }
          } catch {
            data = null;
          }
        }

        // Se não houver filtros ou a busca customizada vier vazia, fallback para as 5 padrão
        if (ignore) return;
        if (!data || !data.questoes || data.questoes.length === 0) {
          const res = await fetch(`/api/questions?limit=5`);
          data = await res.json();
        }

        if (!ignore && data && data.questoes && data.questoes.length > 0) {
          const parsedList = data.questoes.map((q: any) => {
            const { corpo, alternativas } = extrairEnunciadoEAlternativas(q.enunciado);
            return { ...q, enunciado_limpo: corpo, alternativas };
          });
          setQuestions(parsedList);
          setSessionMode("standby");
        }
      } catch (err) {
        console.error("Erro ao carregar sessão:", err);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    carregarSessao();
    return () => {
      ignore = true;
    };
  }, [
    queryId,
    sessionQuery,
    modeQuery,
    // Apenas standby consome preferências do perfil; sessões explícitas não devem reiniciar com a hidratação do perfil.
    !queryId && sessionQuery !== "simulado" && sessionQuery !== "treino" ? profile?.id : undefined,
    !queryId && sessionQuery !== "simulado" && sessionQuery !== "treino" ? profile?.objetivoPrincipal : undefined,
  ]);

  // Carregamento paginado sob demanda (em lotes de 100) quando o aluno avança ou salta
  useEffect(() => {
    if (sessionType !== "treino" || !treinoFilters || totalCount <= 0) return;
    const pageNeeded = Math.floor(currentIndex / 100) + 1;
    if (loadedPages.has(pageNeeded)) return;

    let ignore = false;
    const generation = sessionGenerationRef.current;
    setLoadingChunk(true);

    fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filters: treinoFilters,
        limit: 100,
        page: pageNeeded,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (ignore || generation !== sessionGenerationRef.current) return;
        if (data && data.questoes && Array.isArray(data.questoes)) {
          const parsedBatch = data.questoes.map((q: any) => {
            const { corpo, alternativas } = extrairEnunciadoEAlternativas(q.enunciado);
            return { ...q, enunciado_limpo: corpo, alternativas };
          });
          const start = (pageNeeded - 1) * 100;
          setQuestions((prev) => {
            // slice mantém vazio o lugar das que ainda não vieram; espalhar com ... poria undefined, e a tela quebraria ao ler uma delas
            const next = prev.slice();
            if (next.length < totalCount) next.length = totalCount;
            parsedBatch.forEach((q: any, i: number) => {
              next[start + i] = q;
            });
            return next;
          });
          setLoadedPages((prev) => new Set(prev).add(pageNeeded));
        }
      })
      .catch((err) => console.error("Erro ao carregar lote de questões:", err))
      .finally(() => {
        if (!ignore && generation === sessionGenerationRef.current) setLoadingChunk(false);
      });

    return () => {
      ignore = true;
    };
  }, [currentIndex, sessionType, treinoFilters, totalCount, loadedPages]);

  const entregarSimulado = async () => {
    // O relógio pode zerar com a entrega já a caminho: a prova sai uma vez só
    if (entregando.current) return;
    entregando.current = true;
    setSubmitting(true);

    let simuladoId: string | null = null;
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("lemmas_active_simulado");
      if (stored) {
        try {
          const config = JSON.parse(stored);
          simuladoId = config.simuladoId || null;
        } catch {}
      }
    }

    const questionIds = questions.map((q) => q.id);
    const tempoGasto = sessionType === "simulado"
      ? Math.max(0, totalTimeInitial - timeLeft)
      : timeLeft;

    try {
      const res = await fetch("/api/simulados/enviar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          simuladoId,
          questionIds,
          respostasDoUsuario: answers,
          tempoGastoSegundos: tempoGasto,
        }),
      });

      const data = await res.json();
      if (res.ok && data && data.resultado?.resultados) {
        const newSubmitResults: Record<number, SubmitResult> = {};
        data.resultado.resultados.forEach((r: any) => {
          const qIndex = questions.findIndex((q) => q.id === r.questao_id);
          if (qIndex >= 0) {
            newSubmitResults[qIndex] = {
              acertou: r.acertou,
              gabarito: r.gabarito,
              resposta_enviada: r.resposta_enviada,
              // Salvar de novo não refaz a agenda: vale o dia que a primeira entrega já marcou
              sm2: r.sm2 ?? submitResults[qIndex]?.sm2,
            };
          }
        });
        setSubmitResults(newSubmitResults);
        setProvaNaoSalva(data.salvo === false);
      } else {
        // Na segunda tentativa a pessoa já viu a correção: só falta entrar para guardar
        if (res.status === 401 && provaNaoSalva) setShowAuthModal(true);
        throw new Error(data?.error || "Resposta inválida do backend de simulados");
      }
    } catch (err) {
      console.warn("Aviso ao enviar simulado para backend, usando cálculo e persistência local de contingência:", err);
      // Popula submitResults localmente a partir de answers e q.gabarito para revisão perfeita
      const fallbackResults: Record<number, SubmitResult> = {};
      questions.forEach((q, idx) => {
        const resp = answers[q.id];
        const gabarito = (q.gabarito || "").trim().toUpperCase();
        if (resp && temComoCorrigir(q.gabarito, ehDiscursivaNoBanco(q))) {
          const acertou = Boolean(gabarito && resp.toUpperCase() === gabarito);
          fallbackResults[idx] = {
            acertou,
            gabarito: gabarito || "(Não informado)",
            resposta_enviada: resp,
            sm2: {
              repeticoes: 1,
              fator_facilidade: 2.5,
              intervalo_dias: acertou ? 3 : 1,
              proxima_revisao_data: new Date(Date.now() + (acertou ? 3 : 1) * 86400000).toISOString(),
            },
          };
        }
      });
      setSubmitResults(fallbackResults);
      setProvaNaoSalva(true);

      // Salva no sessionStorage para histórico de contingência
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("lemmas_last_simulado_backup", JSON.stringify({
            simuladoId,
            questionIds,
            answers,
            tempoGasto,
            timestamp: Date.now(),
          }));
        } catch {}
      }
    } finally {
      entregando.current = false;
      setSubmitting(false);
      setShowConfirmModal(false);
      setSessionMode("result");
    }
  };

  // Cronômetro
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (sessionMode === "active") {
      if (sessionType === "simulado") {
        if (timeLeft > 0) {
          // A hora do fim manda: aba dormindo ou recarga não esticam a prova
          const fim = (fimDaProva.current ??= Date.now() + timeLeft * 1000);
          timer = setInterval(() => setTimeLeft(Math.max(0, Math.ceil((fim - Date.now()) / 1000))), 1000);
        } else if (timeLeft === 0) {
          // Acabou o tempo: entrega o que foi respondido, senão a prova some do histórico
          void entregarSimulado();
        }
      } else {
        // Treino Livre: cronômetro progressivo
        timer = setInterval(() => setTimeLeft((prev) => prev + 1), 1000);
      }
    }
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a entrega lê o estado do instante em que o relógio zera
  }, [sessionMode, sessionType, timeLeft]);

  // Guarda respostas, relógio e lugar a cada mudança: recarregar a página não zera a prova
  useEffect(() => {
    const sessao = sessaoRef.current;
    if (loading || !sessao || sessionMode === "standby") return;
    const progresso: Progresso = {
      modo: sessionMode, answers, submitResults, currentIndex, timeLeft, justificativas,
      hint5Used, hintLevels, hints, hintsHistory, marcadas: [...bookmarks], respondidas: [...answeredIndices], naoSalva: provaNaoSalva,
      fim: sessionType === "simulado" ? fimDaProva.current : null, pareceres: discursiveEvaluations, diagnosticos: diagnosticosIa,
    };
    guardarProgresso(sessao, progresso);
  }, [loading, sessionMode, answers, submitResults, currentIndex, timeLeft, justificativas, hint5Used, hintLevels, hints, hintsHistory, bookmarks, answeredIndices, provaNaoSalva, sessionType, discursiveEvaluations, diagnosticosIa]);

  // Iniciar Simulado Rápido do Standby
  const startWorkoutSimulado = async () => {
    if (!isAuthenticated && !userLoading) {
      setShowAuthModal(true);
      return;
    }
    setLoading(true);
    try {
      const profileFilters = obterFiltrosApiPerfil(profile);
      const hasCustomFilters = !!(
        (profileFilters.materia && profileFilters.materia.length > 0) ||
        (profileFilters.banca && profileFilters.banca.length > 0) ||
        profileFilters.categoria_banca
      );

      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(hasCustomFilters ? { filters: profileFilters } : {}),
          limit: 15,
          shuffle: true,
        }),
      });
      const data = await res.json();
      if (data.questoes && data.questoes.length > 0) {
        // Vira um simulado como os outros: com endereço próprio, a prova sobrevive a uma recarga
        const ids = data.questoes.map((q: any) => q.id);
        sessionStorage.setItem(
          "lemmas_active_simulado",
          JSON.stringify({ modo: "simulado", ids, tempoTotalSegundos: 45 * 60, nome: "Simulado rápido", totalQuestoes: ids.length, simuladoId: crypto.randomUUID() }),
        );
        window.location.assign(`/resolver?session=simulado&total=${ids.length}`);
        return;
      }
    } catch (err) {
      console.error("Erro ao carregar simulado rápido:", err);
    }
    setLoading(false);
    setSessionType("simulado");
    setSessionMode("active");
    setCurrentIndex(0);
    setAnswers({});
    setSubmitResults({});
    setFeedbacks({});
    setJustificativas({});
    setBookmarks(new Set());
    lousaDocumentsRef.current = {};
    fimDaProva.current = null;
    setTotalTimeInitial(45 * 60);
    setTimeLeft(45 * 60);
  };

  // Iniciar Treino Livre do Standby
  const startWorkoutTreino = () => {
    if (!isAuthenticated && !userLoading) {
      setShowAuthModal(true);
      return;
    }
    // Estudo Livre vai direto para o Banco de Questões com filtros
    router.push("/questoes");
  };

  const handleSelectOption = (key: string) => {
    // Bloqueia alteração/tentativa de acerto caso a questão já tenha sido rendida no Nível 5
    if (hint5Used[currentIndex]) return;
    if (sessionType === "simulado" && !isAuthenticated && !userLoading) {
      setShowAuthModal(true);
      return;
    }
    const currentQuestion = questions[currentIndex];
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: key }));
    setAnsweredIndices((prev) => new Set(prev).add(currentIndex));
  };

  const toggleBookmark = (idx: number) => {
    const next = new Set(bookmarks);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setBookmarks(next);
  };

  const avisarEnvio = (indice: number, texto: string | null) =>
    setErrosDeEnvio(({ [indice]: _antes, ...resto }) => (texto ? { ...resto, [indice]: texto } : resto));

  // Submissão da questão atual (apenas no Modo Treino)
  const handleSubmitCurrent = async (answerOverride?: string, strategyOverride?: string) => {
    const q = questions[currentIndex];
    const userAns = typeof answerOverride === "string" ? answerOverride : (q ? answers[q.id] : undefined);
    if (!q || !userAns || hint5Used[currentIndex]) return;

    // Sem conta a resposta é conferida aqui mesmo, e nada é guardado
    if (!isAuthenticated && !userLoading) {
      medir("resposta_enviada", { tipo: "objetiva", conta: "nao" });
      setSubmitResults((prev) => ({ ...prev, [currentIndex]: { acertou: mesmaLetra(userAns, q.gabarito), gabarito: q.gabarito.trim(), resposta_enviada: userAns } }));
      return;
    }

    // Rastreamento telemetria de dicas socráticas utilizadas para responder
    const qHints = hintsHistory[currentIndex] || [];
    const usedHints = qHints.length > 0;
    const maxHintLevel = usedHints ? Math.max(...qHints.map((h) => h.nivel)) : 0;

    setSubmitting(true);
    avisarEnvio(currentIndex, null);
    try {
      const res = await fetch(`/api/questions/${q.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resposta: userAns,
          aluno_id: profile.isGuest ? 9999 : (profile.id || 9999),
          tempo_segundos: timeLeft,
          confianca: confianca[currentIndex] || 4,
          estrategia_usada: strategyOverride || (usedHints
            ? (estrategias[currentIndex]
                ? `${estrategias[currentIndex]} [Dica Socrática Nível ${maxHintLevel}]`
                : `Dica Socrática Nível ${maxHintLevel}`)
            : (estrategias[currentIndex] || null)),
          anotacoes: justificativas[currentIndex] || null,
          dica_socratica_usada: usedHints,
          nivel_max_dica: maxHintLevel,
          total_dicas_solicitadas: qHints.length,
        }),
      });
      if (res.status === 401) {
        setShowAuthModal(true);
        return;
      }
      const data = await res.json();
      if (res.status === 409 && data.error) {
        avisarEnvio(currentIndex, data.error);
        return;
      }
      if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
      medir("resposta_enviada", { tipo: "objetiva" });
      setSubmitResults((prev) => ({ ...prev, [currentIndex]: data }));
    } catch (err) {
      console.error("Erro na submissão:", err);
      avisarEnvio(currentIndex, "Não deu para conferir agora. Sua escolha continua marcada: confira a internet e tente de novo.");
    } finally {
      setSubmitting(false);
    }
  };

  const currentHintLevel = hintLevels[currentIndex] || 1;

  // Solicitar Dica Socrática (Modo Treino com 5 Níveis Pedagógicos Progressivos)
  const pedirDicaSocratica = async () => {
    if (loadingHint) return;
    const q = questions[currentIndex];
    if (!q) return;

    // Se a 5ª dica já foi revelada nesta questão, nada mais a solicitar
    if (hint5Used[currentIndex]) return;

    if (currentHintLevel === 5) {
      await pedirResolucao();
      return;
    }

    await executarRequisicaoDica(currentHintLevel, false);
  };

  // Desistir vale uma resposta errada, por isso pergunta antes. Quem já respondeu só lê.
  const pedirResolucao = async () => {
    setHintError(null);
    const q = questions[currentIndex];
    if (submitResults[currentIndex] || !temComoCorrigir(q?.gabarito, ehDiscursivaNoBanco(q))) await executarRequisicaoDica(5, false);
    else setShowHint5ConfirmModal(true);
  };

  const confirmarEDesbloquearDica5 = async () => {
    if (loadingHint) return;
    await executarRequisicaoDica(5, true);
  };

  const executarRequisicaoDica = async (targetLevel: number, isLevel5Penalty: boolean) => {
    const q = questions[currentIndex];
    if (!q) return;

    setLoadingHint(true);
    setHintError(null);
    try {
      let accessToken: string | null = null;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        accessToken = session?.access_token || null;
        if (!accessToken) {
          const { data: refreshed } = await supabase.auth.refreshSession();
          accessToken = refreshed?.session?.access_token || null;
        }
      } catch {
        // Prossegue se autenticado via perfil/cookie local
      }
      if (!accessToken && !isAuthenticated && profile?.isGuest) {
        setShowAuthModal(true);
        throw new Error("Faça login para consultar o Tutor Socrático.");
      }

      // P1: A preferência pedagógica explícita do estudante PREVALECE soberanamente.
      // Heurísticas de motivação só são acionadas como sugestão inicial se a preferência não estiver definida.
      const motivacoes = profile?.motivacoesSelecionadas || [];
      const foco = (profile?.focoConcurso || "").toUpperCase();
      const validPreferences = ["conceitual", "rigor_formal", "aplicado_ml", "competitivo"];
      let prefPedagogica = profile?.pedagogicalPreference && validPreferences.includes(profile.pedagogicalPreference)
        ? profile.pedagogicalPreference
        : null;

      if (!prefPedagogica) {
        if (motivacoes.includes("superior_docencia")) {
          prefPedagogica = "rigor_formal";
        } else if (motivacoes.includes("data_science_ml")) {
          prefPedagogica = "aplicado_ml";
        } else if (
          motivacoes.includes("concursos_militares") ||
          ["ITA", "IME", "AFA", "EFOMM", "ESCOLA NAVAL"].some((b) => foco.includes(b))
        ) {
          prefPedagogica = "competitivo";
        } else {
          prefPedagogica = "conceitual";
        }
      }

      const hintHeaders: Record<string, string> = { "Content-Type": "application/json" };
      if (accessToken) hintHeaders["Authorization"] = "Bearer " + accessToken;

      // Resolução completa: a do banco, se já estiver em português. As outras a IA explica em português, com a original de referência.
      const guardada = targetLevel === 5 && resolucaoEmPortugues(q.solucao) ? limparResolucao(q.solucao!) : "";
      const res = guardada ? null : await fetch(targetLevel === 5 ? "/api/ai/solve" : "/api/ai/hint", {
        method: "POST",
        headers: hintHeaders,
        body: JSON.stringify(targetLevel === 5 ? { questao_id: q.id, enunciado: q.enunciado, gabarito: q.gabarito, justificativa: "Resolva a questão passo a passo, até a resposta final.", modo: "explicar" } : {
          exercise_id: q.id,
          id: q.id,
          enunciado: q.enunciado,
          materia: q.materia || "Matemática",
          topico: q.topico || "Matemática",
          subtopico: q.subtopico || null,
          gabarito: q.gabarito || null,
          solucao: q.solucao || null,
          nivel: targetLevel,
          tentativas_anteriores: justificativas[currentIndex] || answers[currentIndex] || null,
          pedagogical_preference: prefPedagogica,
          pedagogicalPreference: prefPedagogica,
          foco_concurso: profile?.focoConcurso || null,
          motivacoes: motivacoes,
        }),
      });

      let data = res ? await res.json().catch(() => ({})) : { dica: guardada, provedor: "banco" };
      const original = res && !res.ok && res.status !== 401 && targetLevel === 5 ? limparResolucao(q.solucao ?? "") : "";
      if (original) data = { dica: original, provedor: "banco", original: true };
      else if (res && !res.ok) {
        throw new Error(data.error || "A dica não chegou agora. Espere um pouco e tente de novo.");
      }
      if (targetLevel === 5 && res && !original) data.dica = data.diagnostico;

      if (data.dica) {
        const novaDica = {
          nivel: targetLevel,
          dica: data.dica,
          diverge: data.conta_diverge === true,
          semReferencia: data.sem_referencia === true,
          doBanco: data.provedor === "banco",
          outraLingua: data.original === true,
          modelo: data.modelo || (data.provedor === "nvidia" ? "NVIDIA Nemotron" : data.provedor === "openrouter" ? "OpenRouter" : "MathAI Engine"),
          confianca: typeof data.confianca === "number" ? data.confianca : 0.95,
        };

        setHints((prev) => ({ ...prev, [currentIndex]: data.dica }));
        setHintMeta((prev) => ({
          ...prev,
          [currentIndex]: {
            modelo: novaDica.modelo,
            confianca: novaDica.confianca,
          },
        }));

        setHintsHistory((prev) => {
          const list = prev[currentIndex] || [];
          const filtered = list.filter((h) => h.nivel !== targetLevel);
          return { ...prev, [currentIndex]: [...filtered, novaDica].sort((a, b) => a.nivel - b.nivel) };
        });

        // Keep the confirmation visible through the request; only close after
        // usable hint content arrives so an API error cannot look like a no-op.
        if (targetLevel === 5) setShowHint5ConfirmModal(false);

        if (targetLevel < 5) {
          setHintLevels((prev) => ({ ...prev, [currentIndex]: Math.min(5, targetLevel + 1) }));
        } else {
          setHintLevels((prev) => ({ ...prev, [currentIndex]: 5 }));
        }

        // Desistiu sem ter respondido: conta como errada. Quem já respondeu fica com a resposta que deu.
        if (isLevel5Penalty) {
          setHint5Used((prev) => ({ ...prev, [currentIndex]: true }));
          setAnsweredIndices((prev) => new Set(prev).add(currentIndex));
          setAnswers((prev) => ({ ...prev, [q.id]: "DICA_5_REVELADA" }));

          const resOficial = q.gabarito || "";

          // 1. Marca tentativa como incorreta no estado da sessão com nota zero no SM-2
          setSubmitResults((prev) => ({
            ...prev,
            [currentIndex]: {
              acertou: false,
              gabarito: resOficial,
              resposta_enviada: "Resolução Revelada (Dica 5 - Rendição)",
              sm2: {
                repeticoes: 0,
                fator_facilidade: 1.3,
                intervalo_dias: 1,
                proxima_revisao_data: new Date(Date.now() + 86400000).toISOString().split("T")[0],
              },
            },
          }));

          // 2. Registra veredito incorreto no estado discursivo
          const evalIncorreto: DiscursiveEvaluationResult = {
            veredito: "incorreto",
            desenvolvimento_presente: false,
            resultado_final_correto: false,
            etapas_corretas: [],
            erros_identificados: ["Resolução oficial revelada via 5ª Dica Socrática (Rendição Pedagógica)."],
            feedback_latex: "Questão encerrada por consulta à Resolução Completa (Nível 5). A resolução comentada passo a passo está disponível no card do Tutor Socrático abaixo.",
            diagnostico: "Resolução oficial revelada via 5ª Dica Socrática. Tentativa computada como incorreta (Nota 0 / SM-2) para fixação pedagógica.",
            precisa_revisao_humana: false,
          };
          setDiscursiveEvaluations((prev) => ({
            ...prev,
            [q.id]: evalIncorreto,
          }));

          // 3. Persistência assíncrona da submissão no Postgres com qualidade de revisão zero e telemetria
          fetch(`/api/questions/${q.id}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              resposta: "DICA_5_REVELADA",
              aluno_id: profile.isGuest ? 9999 : (profile.id || 9999),
              tempo_segundos: timeLeft,
              confianca: 1,
              tipo_erro: "conceitual",
              estrategia_usada: "Dica Socrática Nível 5 (Resolução Revelada / Rendição)",
              anotacoes: "Gabarito revelado via 5ª Dica Socrática. Tentativa zerada no SM-2.",
              dica_socratica_usada: true,
              nivel_max_dica: 5,
              total_dicas_solicitadas: (hintsHistory[currentIndex]?.length || 0) + 1,
              rendicao_nivel_5: true,
            }),
          })
            .then((r) => {
              if (!r.ok) throw new Error(`HTTP ${r.status}`);
            })
            .catch((e) => {
              console.warn("Erro ao registrar submissão de Dica 5:", e);
              avisarEnvio(currentIndex, SEM_GUARDAR);
            });
        }
      } else {
        throw new Error("A MathAI Engine não retornou o conteúdo da dica. Tente novamente.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao carregar dica";
      console.error("Erro ao pedir dica:", err);
      setHintError(msg);
    } finally {
      setLoadingHint(false);
    }
  };

  // Upload e OCR de Caderno (Modo Treino)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageFiles((prev) => ({ ...prev, [currentIndex]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Avaliação Discursiva com MathAI Engine (Lousa, Geometria e Dedução & OCR)
  const submeterResolucaoDiscursiva = async (
    origem: "lousa" | "geometria" | "texto",
    overrideContent?: { texto?: string; imagemBase64?: string; transcricaoConfirmada?: string }
  ) => {
    const q = questions[currentIndex];
    if (!q) return;

    if (hint5Used[currentIndex]) {
      alert("A resolução oficial desta questão já foi revelada (Nível 5). A questão já foi computada como incorreta.");
      return;
    }

    const construcao = fraseDaGeometria(currentIndex);
    let textoDeducao = overrideContent?.texto !== undefined ? overrideContent.texto : (justificativas[currentIndex] || "");
    const imageBase64 = overrideContent?.imagemBase64 !== undefined ? overrideContent.imagemBase64 : (imageFiles[currentIndex] || null);

    if (origem === "geometria" && construcao && !overrideContent?.texto) {
      textoDeducao = `${construcao}${justificativas[currentIndex] ? `\n\nNotas do aluno: ${justificativas[currentIndex]}` : ""}`;
    }

    if (origem === "lousa" && !imageBase64 && !textoDeducao.trim()) {
      alert("Por favor, desenhe seu raciocínio na Lousa de Rascunho antes de avaliar.");
      return;
    }

    if (origem === "geometria" && !textoDeducao.trim() && !construcao) {
      alert("O quadro de geometria está vazio. Construa alguma coisa antes de pedir para conferir.");
      return;
    }

    if (!imageBase64 && !textoDeducao.trim()) {
      alert("Por favor, desenvolva seu raciocínio na lousa, no quadro de geometria ou em texto antes de submeter para avaliação.");
      return;
    }

    const justificativaRequest =
      textoDeducao ||
      (imageBase64
        ? ""
        : origem === "lousa"
          ? "Resolução manuscrita desenhada na Lousa de Rascunho."
          : "Construção geométrica feita no quadro do LemmaS.");

    if (!overrideContent?.transcricaoConfirmada) {
      ocrEvidence.current[q.id] = { origem, texto: textoDeducao, imagemBase64: imageBase64 || undefined };
    }
    setLoadingDiscursive(true);
    setLoadingIa(true);
    try {
      let accessToken: string | null = null;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        accessToken = session?.access_token || null;
        if (!accessToken) {
          const { data: refreshed } = await supabase.auth.refreshSession();
          accessToken = refreshed?.session?.access_token || null;
        }
      } catch {
        // Prossegue se autenticado via perfil/cookie local
      }
      if (!accessToken && !isAuthenticated && profile?.isGuest) {
        setShowAuthModal(true);
        return;
      }

      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (accessToken) {
        headers["Authorization"] = "Bearer " + accessToken;
      }

      const res = await fetch("/api/ai/solve", {
        method: "POST",
        headers,
        body: JSON.stringify({
          questao_id: q.id,
          enunciado: q.enunciado,
          gabarito: q.gabarito || "",
          justificativa: justificativaRequest,
          imagem_base64: imageBase64 || null,
          transcricao_confirmada: overrideContent?.transcricaoConfirmada,
        }),
      });

      const data = await res.json();
      if (res.status === 401) {
        setShowAuthModal(true);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || data.diagnostico || `Falha ao avaliar a resolução (HTTP ${res.status}).`);
      }

      const rawVeredito: "aprovado" | "parcial" | "sem_desenvolvimento" | "incorreto" =
        data.veredito || (data.status_resolucao === "correto" ? "aprovado" : data.status_resolucao === "erro_conta_sinal" ? "parcial" : "incorreto");

      const evalResult: DiscursiveEvaluationResult = {
        veredito: rawVeredito,
        desenvolvimento_presente: Boolean(data.desenvolvimento_presente),
        resultado_final_correto: Boolean(data.resultado_final_correto),
        etapas_corretas: data.etapas_corretas || data.passos || [],
        erros_identificados: data.erros_identificados || (data.linha_do_erro ? [data.linha_do_erro] : []),
        feedback_latex: data.feedback_latex || data.diagnostico || "Avaliação realizada.",
        precisa_revisao_humana: Boolean(data.precisa_revisao_humana),
        ocr_review_required: data.ocr_review_required === true,
        sem_referencia: data.sem_referencia === true,
        diagnostico: data.diagnostico,
        modelo: data.modelo,
        confianca: data.confianca,
        transcricao_latex: data.transcricao_latex,
        linha_do_erro: data.linha_do_erro,
        dica_proximo_passo: data.dica_proximo_passo,
      };

      setDiscursiveEvaluations((prev) => ({ ...prev, [q.id]: evalResult }));
      setDiagnosticosIa((prev) => ({ ...prev, [currentIndex]: data }));

      // REGRA DE OURO PARA sem_desenvolvimento e avaliação inconclusiva:
      // Não marca como respondida, não incrementa respondidasCount, não persiste definitivo
      if (evalResult.precisa_revisao_humana) {
        return;
      }
      if (rawVeredito === "sem_desenvolvimento") {
        return;
      }

      // Identificação e auto-marcação da alternativa (se a questão possuir alternativas)
      const alts =
        q.alternativas && Object.keys(q.alternativas).length > 0
          ? q.alternativas
          : extrairEnunciadoEAlternativas(q.enunciado).alternativas;
      const altKeys = Object.keys(alts || {});
      const hasAlternativas = altKeys.length > 0;

      const rawGab = (q.gabarito || "").trim();
      const cleanGabMatch = rawGab.match(/(?:^|[([{\s]|\b(?:LETRA|OPÇÃO|OPCAO)\s*)([A-E])(?:\b|[)\]}\s.,;]|$)/i);
      const cleanGab = cleanGabMatch ? cleanGabMatch[1].toUpperCase() : rawGab.toUpperCase();

      const matchedGabaritoOption =
        altKeys.find((key) => key.trim().toUpperCase() === cleanGab) ||
        (["A", "B", "C", "D", "E"].includes(cleanGab) ? cleanGab : undefined);

      const isResolutionCorrect = Boolean(
        evalResult.resultado_final_correto ||
        rawVeredito === "aprovado" ||
        data.status_resolucao === "correto"
      );

      const rawAltIdentificada = typeof data.alternativa_identificada === "string" 
        ? data.alternativa_identificada.trim().toUpperCase()
        : typeof data.alternativa === "string" 
        ? data.alternativa.trim().toUpperCase() 
        : null;
      const cleanIdentifiedMatch = rawAltIdentificada?.match(/([A-E])/i);
      const identifiedFromAi = cleanIdentifiedMatch ? cleanIdentifiedMatch[1].toUpperCase() : undefined;

      const optionToSelect = (isResolutionCorrect ? matchedGabaritoOption : identifiedFromAi) || (isResolutionCorrect ? cleanGab : undefined);

      let alreadySubmittedInTreino = false;
      if (hasAlternativas && optionToSelect) {
        // Auto-marca a alternativa identificada tanto em Simulado quanto em Treino
        setAnswers((prev) => ({ ...prev, [q.id]: optionToSelect }));
        setAnsweredIndices((prev) => new Set(prev).add(currentIndex));

        if (sessionType === "treino" && isResolutionCorrect) {
          await handleSubmitCurrent(
            optionToSelect,
            `Resposta identificada na resolução manuscrita (${origem})`
          );
          alreadySubmittedInTreino = true;
        }
      } else {
        // Questão puramente discursiva ou sem alternativa identificada
        setAnsweredIndices((prev) => new Set(prev).add(currentIndex));
      }

      // Telemetria das dicas socráticas utilizadas até a submissão discursiva
      const qHints = hintsHistory[currentIndex] || [];
      const usedHints = qHints.length > 0;
      const maxHintLevel = usedHints ? Math.max(...qHints.map((h) => h.nivel)) : 0;

      // Persistência em public.tentativas e revisao_espacada via API submit
      if (!alreadySubmittedInTreino) {
        try {
          const submitRes = await fetch(`/api/questions/${q.id}/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tipo_questao: "discursiva",
              veredito: rawVeredito,
              resposta: rawVeredito,
              aluno_id: profile.isGuest ? 9999 : (profile.id || 9999),
              tempo_segundos: timeLeft,
              confianca: confianca[currentIndex] || 4,
              estrategia_usada: `Discursiva (${origem})`,
              anotacoes: evalResult.feedback_latex,
              dica_socratica_usada: usedHints,
              nivel_max_dica: maxHintLevel,
              total_dicas_solicitadas: qHints.length,
              avaliacao_ia: data,
              precisa_revisao_humana: data.precisa_revisao_humana === true,
              transcricao_confirmada: overrideContent?.transcricaoConfirmada || null,
              justificativa_texto: justificativaRequest || null,
              imagem_base64: imageBase64 || null,
              origem: origem || "bancada",
            }),
          });
          const submitData = await submitRes.json();
          if (!submitRes.ok || submitData.error) throw new Error(submitData.error || `HTTP ${submitRes.status}`);
          medir("resposta_enviada", { tipo: "discursiva" });
          setSubmitResults((prev) => ({ ...prev, [currentIndex]: submitData }));
          avisarEnvio(currentIndex, null);
        } catch (saveErr) {
          console.warn("Aviso ao persistir tentativa discursiva:", saveErr);
          avisarEnvio(currentIndex, SEM_GUARDAR);
        }
      }
    } catch (err) {
      console.error("Erro ao avaliar com MathAI Engine:", err);
      window.alert(err instanceof Error ? err.message : "Não foi possível avaliar sua resolução. Tente novamente.");
    } finally {
      setLoadingDiscursive(false);
      setLoadingIa(false);
    }
  };

  const confirmarLeituraOcr = async (text: string) => {
    if (!currentQ) return;
    const evidence = ocrEvidence.current[currentQ.id];
    if (!evidence) return;
    await submeterResolucaoDiscursiva(evidence.origem, { ...evidence, transcricaoConfirmada: text });
  };


  const enviarParaMathAiEngine = async () => {
    await submeterResolucaoDiscursiva("texto");
  };

  // Explicação da IA, no treino e na correção do simulado
  const pedirExplicacao = async (q: Question, pedido: string) => {
    if (resolucoesIa[q.id]) return;

    setLoadingResolucaoIa((prev) => ({ ...prev, [q.id]: true }));
    setSemExplicacao((prev) => ({ ...prev, [q.id]: false }));
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (session?.access_token) {
        headers["Authorization"] = "Bearer " + session.access_token;
      }
      const res = await fetch("/api/ai/solve", {
        method: "POST",
        headers,
        body: JSON.stringify({ questao_id: q.id, enunciado: q.enunciado, gabarito: q.gabarito, justificativa: pedido, modo: "explicar" }),
      });
      const data = await res.json();
      // Sem o texto, guardar a resposta deixaria uma caixa vazia e sem botão para pedir de novo
      if (!res.ok || !data?.diagnostico) throw new Error(`HTTP ${res.status}`);
      setResolucoesIa((prev) => ({ ...prev, [q.id]: data }));
    } catch (err) {
      console.warn("A explicação da IA não chegou:", err);
      setSemExplicacao((prev) => ({ ...prev, [q.id]: true }));
    } finally {
      setLoadingResolucaoIa((prev) => ({ ...prev, [q.id]: false }));
    }
  };

  const pedirExplicacaoPosSimulado = (q: Question) =>
    pedirExplicacao(
      q,
      `O estudante assinalou a alternativa: (${answers[q.id] || "Não respondeu (em branco)"}). Explique o passo a passo completo da questão e diagnostique a pegadinha ou raciocínio por trás da alternativa assinalada.`,
    );

  const pedirExplicacaoTreino = (q: Question, respostaAluno?: string) =>
    pedirExplicacao(
      q,
      `O estudante assinalou a alternativa: (${respostaAluno || answers[q.id] || "Dúvida do aluno"}). Gabarito oficial: (${q.gabarito}). Apresente a resolução axiomática passo a passo, evidencie o lema ou princípio teórico determinante e aponte a pegadinha ou distrator da alternativa assinalada.`,
    );

  // Feedback do Aluno
  const updateFeedbackState = (idx: number, patch: Partial<FeedbackState>) => {
    setFeedbacks((prev) => {
      const current = prev[idx] || {
        util: null,
        concorda: null,
        comentario: "",
        submitting: false,
        submitted: false,
        error: null,
      };
      return {
        ...prev,
        [idx]: { ...current, ...patch },
      };
    });
  };

  const handleSendFeedback = async (
    qId: number,
    idx: number,
    tipo: "diagnostico_ia" | "dica",
    modelo: string,
    confiancaStr: string
  ) => {
    const fb = feedbacks[idx] || {
      util: null,
      concorda: null,
      comentario: "",
      submitting: false,
      submitted: false,
      error: null,
    };

    if (fb.util === null && fb.concorda === null) return;
    updateFeedbackState(idx, { submitting: true, error: null });

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questao_id: qId,
          aluno_id: profile.isGuest ? 9999 : (profile.id || 9999),
          tentativa_id: submitResults[idx]?.id || null,
          avaliacao_ia_id: diagnosticosIa[idx]?.id || null,
          tipo,
          util: fb.util,
          concorda_diagnostico: fb.concorda,
          modelo_ia: modelo,
          confianca_ia: confiancaStr,
          comentario: fb.comentario || null,
          metadados: {
            questao_index: idx,
            questao_id: qId,
            resposta_estudante: answers[qId] || answers[idx] || null,
            tentativa_id: submitResults[idx]?.id || null,
            avaliacao_ia_id: diagnosticosIa[idx]?.id || null,
          },
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        updateFeedbackState(idx, { submitting: false, submitted: true });
      } else {
        updateFeedbackState(idx, {
          submitting: false,
          error: data.error || "Erro ao registrar feedback no Supabase.",
        });
      }
    } catch (err) {
      updateFeedbackState(idx, {
        submitting: false,
        error: "Falha de conexão ao enviar feedback.",
      });
    }
  };

  // Contagens para o Simulado & Treino: objetivas respondidas + discursivas com veredito válido + rendição dica 5
  const respondidasCount = useMemo(() => {
    const answeredIds = new Set<number>();
    Object.keys(answers).forEach((idStr) => {
      const qId = parseInt(idStr, 10);
      if (answers[qId] !== undefined) answeredIds.add(qId);
    });
    Object.entries(discursiveEvaluations).forEach(([idStr, evalObj]) => {
      const qId = parseInt(idStr, 10);
      if (evalObj && evalObj.veredito !== "sem_desenvolvimento" && !evalObj.precisa_revisao_humana) {
        answeredIds.add(qId);
      }
    });
    Object.entries(hint5Used).forEach(([idxStr, used]) => {
      if (used) {
        const idx = parseInt(idxStr, 10);
        const q = questions[idx];
        if (q) answeredIds.add(q.id);
      }
    });
    return answeredIds.size;
  }, [answers, discursiveEvaluations, hint5Used, questions]);

  if (loading) {
    return (
      <p className="at-pagina at-apoio" role="status">
        Abrindo as questões…
      </p>
    );
  }

  const currentQ = questions[currentIndex] || questions[0];
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const relogio = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  const currentResult = submitResults[currentIndex];
  const currentDiagnostico = diagnosticosIa[currentIndex];
  const currentImage = imageFiles[currentIndex];

  const emBrancoCount = Math.max(0, (totalCount > 0 ? totalCount : questions.length) - respondidasCount);

  // De onde vêm as questões desta sessão, quando é tudo do mesmo lugar
  let sessionBannerText = sessionType === "simulado" ? "Simulado" : "Treino";
  if (questions.length > 1) {
    const firstQ = questions[0];
    const sameBanca = questions.every((q) => q.banca === firstQ.banca);
    const sameAno = questions.every((q) => q.ano === firstQ.ano);
    const sameMateria = questions.every((q) => q.materia === firstQ.materia);
    if (sameBanca && firstQ.banca) sessionBannerText += ` ${firstQ.banca}${sameAno && firstQ.ano ? ` ${firstQ.ano}` : ""}`;
    else if (sameMateria && firstQ.materia) sessionBannerText += ` de ${firstQ.materia}`;
  }

  const pedirLogin = showAuthModal && <PedirLogin sessaoCaiu={isAuthenticated} aoFechar={() => setShowAuthModal(false)} />;

  // ==========================================
  // ESPERA
  // ==========================================
  if (sessionMode === "standby") {
    return (
      <>
        <Espera
          aviso={naoAbriu}
          aoTreinar={startWorkoutTreino}
          aoSimular={startWorkoutSimulado}
          foco={
            profileStandbyDescricao && (
              <p>
                Foco ativo do seu perfil: <b>{profileStandbyDescricao}</b>. O simulado rápido já segue esse foco.
              </p>
            )
          }
        />
        {pedirLogin}
      </>
    );
  }

  // ==========================================
  // RESULTADO
  // ==========================================
  if (sessionMode === "result") {
    const getQuestionOutcome = (q: Question, idx: number): Desfecho => {
      const resp = answers[q.id];
      if (!temComoCorrigir(q.gabarito, ehDiscursivaNoBanco(q))) return "fora";
      if (hint5Used[idx] || resp === "DICA_5_REVELADA") {
        return "erro";
      }
      const discEval = discursiveEvaluations[q.id];
      if (discEval && !discEval.precisa_revisao_humana && discEval.veredito !== "sem_desenvolvimento") {
        return discEval.veredito === "aprovado" || discEval.resultado_final_correto ? "acerto" : "erro";
      }
      const subRes = submitResults[idx];
      if (subRes) {
        if (subRes.acertou) return "acerto";
        // O servidor devolve também as que ficaram sem resposta ou sem gabarito: não são erro
        return resp && subRes.gabarito ? "erro" : "em_branco";
      }
      const rawGab = (q.gabarito || "").trim();
      if (!resp || !rawGab) {
        return "em_branco";
      }
      return resp.trim().toUpperCase() === rawGab.toUpperCase() ? "acerto" : "erro";
    };

    const itens: ItemRevisao[] = [];
    // No treino por filtro a lista é o banco inteiro: só entra na correção o que a pessoa respondeu
    const soRespondidas = sessionType === "treino" && Boolean(treinoFilters) && respondidasCount > 0;
    questions.forEach((q, idx) => {
      if (soRespondidas && getQuestionOutcome(q, idx) === "em_branco") return;
      const bruta = answers[q.id];
      itens.push({
        q,
        idx,
        desfecho: getQuestionOutcome(q, idx),
        resposta: bruta && bruta !== "DICA_5_REVELADA" ? bruta : undefined,
        desistiu: Boolean(hint5Used[idx] || bruta === "DICA_5_REVELADA"),
        parcial: discursiveEvaluations[q.id]?.veredito === "parcial",
        discursiva: q.tipo?.toLowerCase() === "discursiva",
        sm2: submitResults[idx]?.sm2,
      });
    });

    const tempoGastoSegundos = sessionType === "simulado"
      ? Math.max(0, totalTimeInitial - timeLeft)
      : timeLeft;

    const doFiltro = { todas: null, acertos: "acerto", erros: "erro", em_branco: "em_branco" }[reviewFilter];

    return (
      <>
        <Resultado
          treino={sessionType === "treino"}
          itens={itens}
          visiveis={doFiltro ? itens.filter((x) => x.desfecho === doFiltro) : itens}
          minutos={Math.floor(tempoGastoSegundos / 60)}
          segundos={tempoGastoSegundos % 60}
          filtro={reviewFilter}
          aoFiltrar={setReviewFilter}
          abertaId={expandedReviewId}
          aoAbrir={setExpandedReviewId}
          explicacoes={resolucoesIa}
          explicando={loadingResolucaoIa}
          semExplicacao={semExplicacao}
          aoExplicar={pedirExplicacaoPosSimulado}
          aoRefazer={(ids) => {
            sessionStorage.setItem(
              "lemmas_active_treino",
              JSON.stringify({ modo: "treino", inicio: Date.now(), ids, nome: `Refazer (${ids.length})`, totalQuestoes: ids.length, manterOrdem: true }),
            );
            window.location.assign(`/resolver?session=treino&total=${ids.length}`);
          }}
          aoVoltar={() => setSessionMode("standby")}
          naoSalva={provaNaoSalva}
          salvando={submitting}
          aoSalvar={entregarSimulado}
        />
        {pedirLogin}
      </>
    );
  }

  // ==========================================
  // QUESTÃO ABERTA (SIMULADO OU TREINO)
  // ==========================================
  const effectiveTotal = totalCount > 0 ? totalCount : (questions.length || 1);

  if (loadingChunk && !currentQ) {
    return (
      <p className="at-pagina at-apoio" role="status">
        Buscando a questão {currentIndex + 1}…
      </p>
    );
  }

  if (!currentQ || questions.length === 0) {
    return (
      <div className="at-pagina">
        <h1>Nenhuma questão chegou até aqui</h1>
        <p className="mt-2 mb-6">A lista pode ter ficado vazia, ou a conexão falhou no caminho.</p>
        <button type="button" onClick={() => setSessionMode("standby")} className="at-botao">
          Começar outra
        </button>
      </div>
    );
  }

  const isQuestionDiscursiva = Boolean(
    currentQ?.tipo?.toLowerCase() === "discursiva" ||
    currentQ?.gabarito?.toLowerCase().includes("discursiv")
  );
  const { corpo, alternativas } = extrairEnunciadoEAlternativas(currentQ.enunciado, isQuestionDiscursiva);
  const isSimuladoAtivo = sessionType === "simulado";
  const isDiscursiva = Boolean(
    isQuestionDiscursiva ||
    (currentQ?.tipo?.toLowerCase() !== "objetiva" && Object.keys(alternativas).length === 0)
  );
  const discursiveEval = currentQ ? discursiveEvaluations[currentQ.id] : undefined;

  // Fixed blocks of 20; jump controls stay visible without horizontal scrolling.
  const windowStart = Math.floor(currentIndex / windowSize) * windowSize;
  const endIndex = Math.min(windowStart + windowSize, effectiveTotal);
  const visibleQuestionIndices = Array.from(
    { length: Math.max(0, endIndex - windowStart) },
    (_, i) => windowStart + i
  );

  const handleJumpToQuestion = (target?: number) => {
    const val = target !== undefined ? target : parseInt(jumpValue, 10);
    if (!isNaN(val) && val >= 1 && val <= effectiveTotal) {
      setCurrentIndex(val - 1);
    }
    setJumpValue("");
  };

  const travada = Boolean(hint5Used[currentIndex]);
  const resposta = answers[currentQ.id];
  const corrigida = !isSimuladoAtivo && !isDiscursiva && !travada ? currentResult : undefined;
  const letraCerta = (corrigida?.gabarito ?? (travada ? currentQ.gabarito : undefined))?.trim().toUpperCase();
  const explicacao = resolucoesIa[currentQ.id];
  const gabaritoLegivel = isSpuriousGabarito(currentQ.gabarito, isDiscursiva) ? undefined : gabaritoParaMostrar(currentQ.gabarito);
  const semCorrecao = isDiscursiva || temComoCorrigir(currentQ.gabarito) ? null : foiAnulada(currentQ.gabarito) ? AVISO_ANULADA : AVISO_SEM_GABARITO;
  const avaliando = loadingDiscursive || loadingIa;
  // O gabarito da discursiva só aparece com a resolução aprovada: antes disso ele entregaria a resposta a quem ainda vai corrigir a conta.
  const mostrarGabarito = gabaritoLegivel && !travada && !isSimuladoAtivo && !discursiveEval?.precisa_revisao_humana && discursiveEval?.veredito === "aprovado";
  const ultima = currentIndex >= effectiveTotal - 1;
  const comImagens = hasImageAlternatives(alternativas);
  const abrirLogin = () => setShowAuthModal(true);

  const estadoDoNumero = (i: number): EstadoNumero => {
    const q = questions[i];
    if (hint5Used[i]) return "errada";
    const lida = q && discursiveEvaluations[q.id];
    if (lida && !lida.precisa_revisao_humana) {
      if (lida.veredito === "sem_desenvolvimento") return undefined;
      return lida.veredito === "aprovado" ? "certa" : lida.veredito === "parcial" ? "parcial" : "errada";
    }
    if (!isSimuladoAtivo && submitResults[i]) return submitResults[i].acertou ? "certa" : "errada";
    return (q && answers[q.id] !== undefined) || answeredIndices.has(i) ? "respondida" : undefined;
  };

  const direcao = (
    <>
    <Direcao
      dicas={hintsHistory[currentIndex] ?? (hints[currentIndex] ? [{ nivel: 1, dica: hints[currentIndex] }] : [])}
      nivel={currentHintLevel}
      desistiu={travada}
      respondida={!travada && (!!currentResult || !!semCorrecao)}
      carregando={loadingHint}
      erro={showHint5ConfirmModal ? null : hintError}
      gabarito={gabaritoLegivel}
      guardada={isSimuladoAtivo}
      aoPedir={pedirDicaSocratica}
      aoPular={pedirResolucao}
    />
      {/* Na discursiva, só depois de aprovada: com a conta ainda em aberto, os caminhos entregariam a resposta */}
      {!isSimuladoAtivo && (travada || !!semCorrecao || (isDiscursiva ? discursiveEval?.veredito === "aprovado" && !discursiveEval.precisa_revisao_humana : !!currentResult)) && (
        <DoisCaminhos
          key={currentQ.id}
          questaoId={currentQ.id}
          registro={cacheCaminhos[currentQ.id]}
          aoSalvar={(registro) => setCacheCaminhos((atual) => ({ ...atual, [currentQ.id]: registro }))}
        />
      )}
    </>
  );

  const cartao = isSimuladoAtivo && (
    <Cartao
      atual={currentIndex}
      ir={(i) => {
        setCurrentIndex(i);
        setMostrarCartao(false);
      }}
      linhas={Array.from({ length: effectiveTotal }, (_, i): LinhaCartao => {
        const q = questions[i];
        return {
          i,
          marcada: q && answers[q.id],
          opcoes: Object.keys(q?.alternativas ?? {}).length,
          semLetra: Boolean(q && (q.tipo?.toLowerCase() === "discursiva" || q.gabarito?.toLowerCase().includes("discursiv"))),
          respondida: Boolean(estadoDoNumero(i)),
          voltar: bookmarks.has(i),
        };
      })}
    />
  );

  const folhaDaConta = (
    <section ref={bancadaRef} id="bancada-resolucao" className={s.conta} aria-label="Sua conta">
      <div className={s.contaTopo}>
        <div className="at-seg" role="group" aria-label="Onde resolver">
          <button type="button" aria-pressed={bancadaModo === "lousa"} onClick={() => (bancadaModo === "lousa" ? setBancadaModo(null) : ativarEIrParaBancada("lousa"))}>
            Lousa
          </button>
          <button type="button" aria-pressed={bancadaModo === "geometria"} onClick={() => (bancadaModo === "geometria" ? setBancadaModo(null) : ativarEIrParaBancada("geometria"))}>
            Geometria
          </button>
          <button type="button" aria-pressed={bancadaModo === "texto"} onClick={() => (bancadaModo === "texto" ? setBancadaModo(null) : ativarEIrParaBancada("texto"))}>
            Texto ou foto
          </button>
        </div>
        <button
          type="button"
          className="at-contorno at-curto"
          title="Lousa em tela cheia, com a questão por cima"
          onClick={() => {
            if (!bancadaModo) setBancadaModo("lousa");
            setModoFocoAtivo(true);
          }}
        >
          Modo foco
        </button>
      </div>

      {!bancadaModo && (
        <div className={s.vazia}>
          <p>{isDiscursiva ? "Aqui vale o caminho inteiro, não só o resultado." : "Faça a conta aqui. O rascunho fica guardado com a questão."}</p>
          <button type="button" className="at-contorno" onClick={() => ativarEIrParaBancada("lousa")}>
            {getLousaDocument(currentIndex).strokes.length > 0 ? "Voltar ao rascunho" : "Abrir a lousa"}
          </button>
        </div>
      )}

      {bancadaModo === "lousa" && !modoFocoAtivo && (
        <div className={s.instrumento}>
          <SpenSmartCanvas
            key={`spen-canvas-q${currentIndex}-${currentQ?.id ?? 'none'}`}
            documentState={getLousaDocument(currentIndex)}
            onStrokesChange={handleLousaStrokesChange}
            onEvaluateOcr={async (b64) => {
              setLousaHasStrokes((prev) => ({ ...prev, [currentIndex]: true }));
              setImageFiles((prev) => ({ ...prev, [currentIndex]: b64 }));
              await submeterResolucaoDiscursiva("lousa", { imagemBase64: b64 });
            }}
            isEvaluating={loadingDiscursive}
            primaryEvaluate={isDiscursiva}
          />
        </div>
      )}

      {bancadaModo === "geometria" && !modoFocoAtivo && (
        <div className={s.instrumento}>
          <QuadroGeometria
            key={`geo-board-q${currentIndex}-${currentQ?.id ?? 'none'}`}
            inicial={getGeometria(currentIndex)}
            aoMudar={handleGeometriaChange}
            onClose={() => setBancadaModo(null)}
          />
          <div className={s.responder}>
            <button
              type="button"
              className={isDiscursiva ? "at-botao" : "at-contorno"}
              disabled={loadingDiscursive}
              onClick={() => {
                submeterResolucaoDiscursiva("geometria");
              }}
            >
              Conferir a construção
            </button>
          </div>
        </div>
      )}

      {bancadaModo === "texto" && (
        <div className={`${s.instrumento} ${s.digitar}`}>
          <label className="at-campo">
            Sua dedução
            <textarea
              className="at-entrada"
              value={justificativas[currentIndex] || ""}
              onChange={(e) => setJustificativas({ ...justificativas, [currentIndex]: e.target.value })}
              placeholder="Escreva passo a passo. Fórmulas em LaTeX também valem."
              rows={7}
            />
          </label>
          <div className={s.anexo}>
            <label className="at-contorno">
              {currentImage ? "Trocar a foto" : "Anexar foto do caderno"}
              <input type="file" accept="image/*" onChange={handleImageUpload} />
            </label>
            {currentImage && <span role="status">Foto anexada.</span>}
          </div>
          <div className={s.responder}>
            <button
              type="button"
              className={isDiscursiva ? "at-botao" : "at-contorno"}
              onClick={() => submeterResolucaoDiscursiva("texto")}
              disabled={avaliando || (!currentImage && !justificativas[currentIndex]?.trim())}
            >
              Conferir minha resolução
            </button>
          </div>
        </div>
      )}

      {avaliando && <LendoResolucao />}

      {!avaliando && currentDiagnostico && !isDiscursiva && (
        <Leitura titulo={tituloDaLeitura(currentDiagnostico.status_resolucao, discursiveEval?.ocr_review_required)} modelo={currentDiagnostico.modelo} confianca={currentDiagnostico.confianca}>
          <Trecho titulo="Diagnóstico" texto={currentDiagnostico.diagnostico} />
          <Trecho titulo="O que foi lido da sua conta" texto={currentDiagnostico.transcricao_latex?.replace(/^\\+\s*/gm, "")} />
          <Trecho titulo="Onde o caminho desviou" texto={currentDiagnostico.linha_do_erro} />
          <Trecho titulo="Próximo passo" texto={currentDiagnostico.dica_proximo_passo} />
        </Leitura>
      )}

      {discursiveEval?.ocr_review_required && (
        <div className="mt-6">
          <OcrReview key={`${currentQ.id}:${discursiveEval.transcricao_latex}`} transcription={discursiveEval.transcricao_latex || ""} pending={loadingDiscursive} onConfirm={confirmarLeituraOcr} />
        </div>
      )}

      {!avaliando && isDiscursiva && discursiveEval && (
        <>
          {discursiveEval.ocr_review_required ? null : discursiveEval.precisa_revisao_humana ? (
            <Leitura titulo="Não deu para concluir. Seu rascunho está guardado." modelo={discursiveEval.modelo}>
              <Trecho titulo="O que aconteceu" texto={discursiveEval.feedback_latex} />
              <button type="button" className="at-contorno justify-self-start" onClick={() => ativarEIrParaBancada("texto")}>
                Voltar e enviar de novo
              </button>
            </Leitura>
          ) : discursiveEval.veredito === "sem_desenvolvimento" ? (
            <div className={s.leitura}>
              <h3>Falta mostrar o caminho</h3>
              <p>
                Você indicou o resultado final, mas em questões discursivas é obrigatório demonstrar o raciocínio (na lousa, no quadro de geometria, em foto ou em texto) para validar os pontos.
              </p>
              <button type="button" className="at-contorno justify-self-start" onClick={() => ativarEIrParaBancada("texto")}>
                Escrever o desenvolvimento
              </button>
            </div>
          ) : (
            !(travada && discursiveEval.veredito === "incorreto") && (
              <Leitura {...VEREDITOS[discursiveEval.veredito]} modelo={discursiveEval.modelo} confianca={discursiveEval.sem_referencia ? undefined : discursiveEval.confianca}>
                {discursiveEval.sem_referencia && <SemGabarito />}
                <Trecho
                  titulo="Parecer"
                  texto={
                    discursiveEval.veredito === "aprovado"
                      ? resumirVereditoAprovado(discursiveEval.feedback_latex, discursiveEval.etapas_corretas.length > 0)
                      : discursiveEval.feedback_latex
                  }
                />
                {discursiveEval.veredito === "aprovado" && <Trecho titulo="O que foi lido da sua conta" texto={discursiveEval.transcricao_latex?.replace(/^\\+\s*/gm, "")} />}
                {discursiveEval.veredito !== "incorreto" && <Trecho titulo="Passos que valem" lista={discursiveEval.etapas_corretas} />}
                {discursiveEval.veredito !== "aprovado" && (
                  <Trecho titulo={discursiveEval.veredito === "parcial" ? "O que falta acertar" : "Onde o raciocínio falhou"} lista={discursiveEval.erros_identificados} />
                )}
                {!travada && <Trecho titulo="Próximo passo" texto={discursiveEval.dica_proximo_passo} />}
              </Leitura>
            )
          )}
          {(mostrarGabarito || currentResult?.sm2) && (
            <div className={s.resultado}>
              {mostrarGabarito && <Trecho titulo="Gabarito da prova" texto={gabaritoLegivel} />}
              {currentResult?.sm2 && <p className="at-apoio mt-3">Esta questão volta para revisão {quandoRevisar(currentResult.sm2)}.</p>}
            </div>
          )}
        </>
      )}
    </section>
  );

  return (
    <div>
      <div className={s.topo}>
        <span className={s.relogio} role="timer" aria-label={isSimuladoAtivo ? "Tempo que falta" : "Tempo de treino"} data-fim={(isSimuladoAtivo && timeLeft < 300) || undefined}>
          {relogio}
        </span>
        <p>
          {sessionBannerText}, {respondidasCount} de {effectiveTotal.toLocaleString("pt-BR")} {effectiveTotal === 1 ? "respondida" : "respondidas"}
          {isSimuladoAtivo && ". Dicas e gabarito só depois de entregar."}
        </p>
        {isSimuladoAtivo ? (
          <button type="button" onClick={() => setShowConfirmModal(true)} className="at-botao at-curto">
            Entregar
          </button>
        ) : (
          <button type="button" onClick={() => setSessionMode("result")} className="at-contorno at-curto">
            Concluir treino
          </button>
        )}
      </div>

      {!isSimuladoAtivo && effectiveTotal > 1 && (
        <Numeros
          indices={visibleQuestionIndices}
          atual={currentIndex}
          total={effectiveTotal}
          estado={estadoDoNumero}
          marcada={(i) => bookmarks.has(i)}
          bloco={windowSize}
          ir={setCurrentIndex}
          valor={jumpValue}
          aoDigitar={setJumpValue}
          aoIr={() => handleJumpToQuestion()}
        />
      )}

      <div className={s.mesa} data-prova={isSimuladoAtivo || undefined} data-resolucao={(!isSimuladoAtivo && hintsHistory[currentIndex]?.some((d) => d.nivel === 5)) || undefined}>
        {isSimuladoAtivo && <div className={s.lateral}>{cartao}</div>}

        <section className={s.questao}>
          <h1 className="text-2xl">{effectiveTotal > 1 ? `Questão ${currentIndex + 1} de ${effectiveTotal.toLocaleString("pt-BR")}` : nomeDaProva(currentQ)}</h1>
          <div className={s.fonte}>
            <span>
              {effectiveTotal > 1 && `${nomeDaProva(currentQ)}. `}
              <ProsaLema texto={[currentQ.materia, currentQ.topico].filter((x, i, l) => x && l.indexOf(x) === i).join(", ")} />
              {isDiscursiva && ", discursiva"}.
            </span>
            <Dificuldade nivel={currentQ.dificuldade} />
            {!isSimuladoAtivo && lemaConferido(currentQ) && <LemaBadge lemaCodigo={currentQ.lema_codigo} lemaId={currentQ.lema_id} />}
          </div>

          <div className={s.enunciado}>
            <MathText text={corpo} />
          </div>
          {currentQ.figura_path && !corpo.includes("![") && !comImagens && <Figura key={currentQ.id} caminho={currentQ.figura_path} className={s.figura} />}

          {Object.keys(alternativas).length > 0 && (
            <Alternativas
              alternativas={alternativas}
              comImagens={comImagens}
              resposta={resposta}
              letraCerta={letraCerta}
              conferida={!!corrigida}
              travada={(!isSimuladoAtivo && (currentResult !== undefined || !!semCorrecao)) || travada}
              aoMarcar={handleSelectOption}
            />
          )}

          {!isAuthenticated && !userLoading && (
            <p className="at-aviso mt-5">
              {isSimuladoAtivo ? "Para fazer o simulado, " : isDiscursiva ? "Para a IA ler a sua resolução, " : "Você já pode responder. Para guardar a resposta e ter a ajuda da IA, "}
              <button type="button" className="underline underline-offset-4" onClick={abrirLogin}>
                entre ou crie a sua conta
              </button>
              . É grátis.
            </p>
          )}

          {semCorrecao && !isSimuladoAtivo && <p className="at-aviso mt-5">{semCorrecao}</p>}

          {!isSimuladoAtivo && !isDiscursiva && !semCorrecao && !currentResult && !travada && (
            <div className={s.responder}>
              <button type="button" className="at-botao" onClick={() => { acabouDeConferir.current = true; handleSubmitCurrent(); }} disabled={submitting || !resposta}>
                {submitting ? "Conferindo…" : "Conferir"}
              </button>
              {!resposta && <span className="at-apoio">Escolha uma alternativa.</span>}
            </div>
          )}

          {errosDeEnvio[currentIndex] && (
            <p role="alert" className="at-aviso mt-5">
              {errosDeEnvio[currentIndex]}
            </p>
          )}

          {travada && <p className="at-aviso mt-5">Você abriu a resolução completa. A questão contou como errada e volta para revisão amanhã.</p>}

          {corrigida && (
            <div className={s.resultado}>
              <h3 role="status" tabIndex={-1} ref={focarResultado}>
                <i className={s.ponto} data-ponto={corrigida.acertou ? "cheio" : "vazado"} />
                {corrigida.acertou ? "Certa." : "Ainda não."}
              </h3>
              <p className="mt-2">
                {/^[A-E]$/i.test(corrigida.resposta_enviada) && `Você marcou ${corrigida.resposta_enviada}. `}
                {!corrigida.acertou && (
                  <>
                    O gabarito é <MathText text={corrigida.gabarito} />.{" "}
                  </>
                )}
                {corrigida.sm2 && `Esta questão volta para revisão ${quandoRevisar(corrigida.sm2)}.`}
              </p>
              {explicacao ? (
                <Leitura titulo="Explicação" modelo={explicacao.modelo} confianca={explicacao.conta_diverge || explicacao.sem_referencia ? undefined : explicacao.confianca}>
                  {explicacao.conta_diverge && <ContaDiverge />}
                  {explicacao.sem_referencia && <SemGabarito />}
                  <Trecho titulo="Passo a passo" texto={explicacao.diagnostico || ""} />
                  <Trecho titulo="Lema que decide" texto={explicacao.dica_proximo_passo} />
                  <label className="at-campo">
                    O que você leva desta questão (opcional)
                    <input
                      type="text"
                      className="at-entrada"
                      value={justificativas[currentIndex] || ""}
                      onChange={(e) => setJustificativas((prev) => ({ ...prev, [currentIndex]: e.target.value }))}
                      placeholder="Ex.: conferir se o denominador pode zerar"
                    />
                  </label>
                </Leitura>
              ) : (
                <div className={s.responder}>
                  <button type="button" className="at-contorno" onClick={() => pedirExplicacaoTreino(currentQ, corrigida.resposta_enviada)} disabled={loadingResolucaoIa[currentQ.id]}>
                    Pedir a explicação
                  </button>
                  {!ultima && (
                    <button type="button" className="at-texto" onClick={() => setCurrentIndex((prev) => Math.min(effectiveTotal - 1, prev + 1))}>
                      Próxima questão
                    </button>
                  )}
                </div>
              )}
              {loadingResolucaoIa[currentQ.id] && <EscrevendoExplicacao />}
              {semExplicacao[currentQ.id] && <ExplicacaoNaoChegou />}
              {!isSimuladoAtivo && <QuestionDiscussion key={`q-convite-${currentQ.id}`} questionId={currentQ.id} convite={corrigida.acertou ? "acertou" : "errou"} />}
            </div>
          )}

          <div className={s.miudos}>
            {!isSimuladoAtivo && !corrigida && <QuestionDiscussion key={`q-disc-${currentQ.id}`} questionId={currentQ.id} />}
            <button type="button" className="at-texto" onClick={() => setShowReportModal(true)}>
              Avisar de um erro
            </button>
            <span className="at-apoio">#{currentQ.id}</span>
          </div>
        </section>

        {folhaDaConta}

        {!isSimuladoAtivo && (
          <aside className={s.direcao} id="direcao" aria-label="Direção">
            <div>
              <h2 className="flex items-center gap-3 [&_svg]:w-7">
                <Agulha nivel={travada ? 7.5 : currentHintLevel - 1} />
                Direção
              </h2>
              {!modoFocoAtivo && direcao}
            </div>
          </aside>
        )}
      </div>

      <div className={s.passos} data-barra>
        {effectiveTotal > 1 && (
          <button type="button" className="at-texto" onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))} disabled={currentIndex === 0}>
            Anterior
          </button>
        )}
        {effectiveTotal > 1 && (
          <button type="button" className="at-texto" aria-pressed={bookmarks.has(currentIndex)} onClick={() => toggleBookmark(currentIndex)}>
            <span className={s.soMesa}>{bookmarks.has(currentIndex) ? "Marcada para voltar" : "Voltar nesta depois"}</span>
            <span className={s.soCelular}>{bookmarks.has(currentIndex) ? "Marcada" : "Marcar"}</span>
          </button>
        )}
        {isSimuladoAtivo ? (
          <button type="button" className={`at-texto ${s.soCelular}`} onClick={() => setMostrarCartao(true)}>
            Cartão
          </button>
        ) : (
          <a className={`at-texto ${s.soCelular}`} href="#direcao">
            Direção
          </a>
        )}
        {ultima ? (
          <button
            type="button"
            className="at-texto"
            onClick={() => {
              if (isSimuladoAtivo) setShowConfirmModal(true);
              else setSessionMode("result");
            }}
          >
            {isSimuladoAtivo ? "Entregar" : "Concluir"}
          </button>
        ) : (
          <button type="button" className="at-texto" onClick={() => setCurrentIndex((prev) => Math.min(effectiveTotal - 1, prev + 1))}>
            Próxima
          </button>
        )}
      </div>

      {mostrarCartao && (
        <Janela titulo="Cartão-resposta" aoFechar={() => setMostrarCartao(false)} largura={400}>
          <div className="mt-4">{cartao}</div>
        </Janela>
      )}

      {showConfirmModal && (
        <ConfirmarEntrega
          total={effectiveTotal}
          respondidas={respondidasCount}
          emBranco={emBrancoCount}
          enviando={submitting}
          aoFechar={() => setShowConfirmModal(false)}
          aoEntregar={entregarSimulado}
        />
      )}

      <ReportarQuestaoModal isOpen={showReportModal} onClose={() => setShowReportModal(false)} questaoId={currentQ?.id || null} origem="resolver" />

      {modoFocoAtivo && currentQ && (
        <ImmersiveFocusOverlay
          question={currentQ}
          currentIndex={currentIndex}
          totalQuestions={effectiveTotal}
          selectedAnswer={resposta}
          onSelectAnswer={(letra) => {
            handleSelectOption(letra);
          }}
          onNext={currentIndex < effectiveTotal - 1 ? () => setCurrentIndex((i) => i + 1) : undefined}
          onPrev={currentIndex > 0 ? () => setCurrentIndex((i) => i - 1) : undefined}
          activeEngine={
            bancadaModo === "geometria"
              ? "geometria"
              : "spen-dual"
          }
          onChangeEngine={(engine) => {
            if (engine === "geometria") {
              setBancadaModo("geometria");
            } else {
              setBancadaModo("lousa");
            }
          }}
          lousaDocument={getLousaDocument(currentIndex)}
          onLousaStrokesChange={handleLousaStrokesChange}
          geometria={getGeometria(currentIndex)}
          onGeometriaChange={handleGeometriaChange}
          onEvaluateDiscursive={async (tipo, payload) => {
            await submeterResolucaoDiscursiva(tipo, payload);
          }}
          isEvaluating={loadingDiscursive}
          evaluationResult={discursiveEvaluations[currentQ.id]}
          onConfirmOcr={confirmarLeituraOcr}
          onCheck={!isSimuladoAtivo && !isDiscursiva && !currentResult && !travada ? () => handleSubmitCurrent() : undefined}
          isChecking={submitting}
          checkError={errosDeEnvio[currentIndex]}
          checkResult={corrigida}
          clock={relogio}
          clockEnding={isSimuladoAtivo && timeLeft < 300}
          socraticTutor={isSimuladoAtivo ? undefined : direcao}
          hintLevel={travada ? 7.5 : currentHintLevel - 1}
          hasBlockingModal={showHint5ConfirmModal || showAuthModal}
          onDismissModal={() => {
            if (showHint5ConfirmModal && !loadingHint) setShowHint5ConfirmModal(false);
            if (showAuthModal) setShowAuthModal(false);
          }}
          isQuestionLocked={travada || (!isSimuladoAtivo && currentResult !== undefined)}
          onClose={() => setModoFocoAtivo(false)}
        />
      )}

      {/* Depois do modo foco: o dialog nativo abre por cima dele, também em tela cheia */}
      {showHint5ConfirmModal && (
        <ConfirmarDesistencia carregando={loadingHint} erro={hintError} aoFechar={() => setShowHint5ConfirmModal(false)} aoDesistir={confirmarEDesbloquearDica5} />
      )}
      {pedirLogin}
    </div>
  );
}

export default function ResolverPage() {
  return (
    <Suspense
      fallback={
        <p className="at-pagina at-apoio" role="status">
          Abrindo as questões…
        </p>
      }
    >
      <ResolverContent />
    </Suspense>
  );
}
