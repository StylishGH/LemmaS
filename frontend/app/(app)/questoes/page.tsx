"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
const CriarSimuladoModal = dynamic(
  () => import("@/components/CriarSimuladoModal").then((m) => m.CriarSimuladoModal),
  { ssr: false }
);
const ReportarQuestaoModal = dynamic(() => import("@/components/ReportarQuestaoModal"), {
  ssr: false,
});
import { Enunciado } from "@/components/atlas/Enunciado";
import { ProsaLema } from "@/components/atlas/ProsaLema";
import { Comecar } from "@/components/atlas/banco/Comecar";
import { Filtros, type Assunto } from "@/components/atlas/banco/Filtros";
import { Dificuldade, FolhaQuestao, nomeDaProva, type Question } from "@/components/atlas/banco/FolhaQuestao";
import { Trilha } from "@/components/atlas/banco/Trilha";
import f from "@/components/atlas/banco/banco.module.css";
import { useUserProfile } from "@/lib/use-user";
import { obterFiltrosApiPerfil } from "@/lib/pedagogical-engine";
import { QuestionPageCache } from "@/lib/question-page-cache";
import { resumirEnunciado } from "@/lib/resumo-enunciado";
import type { RespostaConferida } from "@/lib/conferir-resposta";
import { guardarFiltro } from "@/lib/ultimo-filtro";
import { useFolhaNoCelular } from "@/lib/use-folha";

const POR_PAGINA = 15;
const CATEGORIAS = [
  ["Todas", "Todas"],
  ["Concurso Militar", "Militares"],
  ["Vestibular & Superior", "Vestibulares"],
  ["Olimpíadas", "Olimpíadas"],
] as const;

const PRIORITIZED_BANCAS = [
  "ITA", "IME", "AFA", "EFOMM", "Escola Naval", "EsPCEx", "Colégio Naval",
  "EPCAR", "ESA", "EEAR", "OBM", "FUVEST", "UNICAMP", "CEDERJ", "ENEM", "IMO", "HMMT"
];

// ============================================================
// HELPERS DE FILTRO MULTI-SELECT
// Todos os filtros são string[] contendo os valores selecionados.
// O valor coringa ("Todas"/"Todos") sozinho significa "sem filtro".
// ============================================================

/** As da primeira pergunta. O resto do acervo está no filtro Prova. */
const PROVAS_DO_COMECO = ["ENEM", "FUVEST", "UNICAMP", "CEDERJ", "EEAR", "ESA", "EsPCEx", "EPCAR", "Colégio Naval", "AFA", "EFOMM", "Escola Naval", "IME", "ITA"];
const OLIMPIADAS = "Olimpíadas";

const VAL_TODAS = "Todas";
const VAL_TODOS = "Todos";

// Quantos valores reais (não-coringa) estão selecionados
const numSelecionados = (arr: string[], valorCoringa: string) =>
  arr.filter((v) => v !== valorCoringa).length;

// Lista legível dos valores selecionados: "EFOMM, CEDERJ"
const joinSelecionados = (arr: string[], valorCoringa: string) =>
  arr.filter((v) => v !== valorCoringa).join(", ");

// Converte o estado string[] em parâmetro de query (?banca=EFOMM,CEDERJ) ou null
const paramFromFiltro = (arr: string[]) => {
  const vals = arr.filter((v) => v !== VAL_TODAS && v !== VAL_TODOS);
  return vals.length > 0 ? vals.join(",") : null;
};

export default function BancoQuestoesPage() {
  const router = useRouter();
  const { profile, isAuthenticated, loading: userLoading } = useUserProfile();

  // Estado dos filtros — todos multi-select (arrays)
  const [bancaFiltro, setBancaFiltro] = useState<string[]>([VAL_TODAS]);
  const [materiaFiltro, setMateriaFiltro] = useState<string[]>([VAL_TODAS]);
  const [topicoFiltro, setTopicoFiltro] = useState<string[]>([VAL_TODOS]);
  const [subtopicoFiltro, setSubtopicoFiltro] = useState<string[]>([VAL_TODOS]);
  const [anoFiltro, setAnoFiltro] = useState<string[]>([VAL_TODOS]);
  const [tipoFiltro, setTipoFiltro] = useState<string[]>([VAL_TODOS]);
  const [dificuldadeFiltro, setDificuldadeFiltro] = useState<string[]>([VAL_TODAS]);
  const [busca, setBusca] = useState<string>("");
  // O texto que já foi para o banco. Uma consulta por letra derrubava a busca por tempo esgotado.
  const [buscaPronta, setBuscaPronta] = useState<string>("");
  useEffect(() => {
    const espera = setTimeout(() => setBuscaPronta(busca.trim()), busca.trim() ? 400 : 0);
    return () => clearTimeout(espera);
  }, [busca]);
  const [lemaFiltro, setLemaFiltro] = useState<string | null>(null);

  // Rótulo amigável do foco pedagógico ativo no momento
  const [personalizationEnabled, setPersonalizationEnabled] = useState(true);
  const profilePreferences = useMemo(() => obterFiltrosApiPerfil(profile), [profile]);
  const profilePreferenceQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (profilePreferences.banca?.length) params.set("prefer_banca", profilePreferences.banca.join(","));
    if (profilePreferences.materia?.length) params.set("prefer_materia", profilePreferences.materia.join(","));
    if (profilePreferences.categoria_banca) params.set("prefer_categoria_banca", profilePreferences.categoria_banca);
    return params.toString();
  }, [profilePreferences]);
  const perfilAtivoDescricao = personalizationEnabled ? profilePreferences.origemDescricao : null;
  const initialFiltersAppliedRef = useRef(false);
  const [initialFiltersReady, setInitialFiltersReady] = useState(false);
  const pageCacheRef = useRef<{ scope: string; cache: QuestionPageCache<any> } | null>(null);
  useEffect(() => () => {
    pageCacheRef.current?.cache.dispose();
    pageCacheRef.current = null;
  }, []);


  // URL parameters are explicit filters; profile preferences only affect ranking.
  useEffect(() => {
    if (userLoading) return;
    if (initialFiltersAppliedRef.current) return;
    initialFiltersAppliedRef.current = true;
    setInitialFiltersReady(true);

    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const urlLema = sp.get("lema") || sp.get("lema_codigo");
      const urlMateria = sp.get("materia");
      const urlBanca = sp.get("banca");
      const urlCategoriaBanca = sp.get("categoria_banca");
      const urlTopico = Array.from(
        new Set(
          sp
            .getAll("topico")
            .flatMap((entry) => entry.split(","))
            .map((s) => s.trim())
            .filter(Boolean)
        )
      );
      const urlSubtopico = Array.from(
        new Set(sp.getAll("subtopico").map((s) => s.trim()).filter(Boolean))
      );
      const urlTipoProva = sp.get("tipo_prova");
      const urlFaseNivel = sp.get("fase_nivel");
      const urlAno = sp.get("ano");
      const urlTipo = sp.get("tipo");
      const urlDificuldade = sp.get("dificuldade");
      const urlBusca = sp.get("search") || sp.get("q");
      const urlPagina = Number(sp.get("pagina"));
      if (Number.isInteger(urlPagina) && urlPagina > 1) setPage(urlPagina);

      const hasUrlFilters = !!(
        urlLema || urlMateria || urlBanca || urlCategoriaBanca ||
        urlTopico.length > 0 || urlSubtopico.length > 0 || urlTipoProva || urlFaseNivel || urlAno ||
        urlTipo || urlDificuldade || urlBusca
      );

      if (hasUrlFilters) {
        if (urlLema) setLemaFiltro(urlLema.trim().toUpperCase());
        if (urlMateria) setMateriaFiltro(urlMateria.split(",").map((s) => s.trim()));
        if (urlBanca) setBancaFiltro(urlBanca.split(",").map((s) => s.trim()));
        if (urlCategoriaBanca) setCategoriaBancaFiltro(urlCategoriaBanca.trim());
        if (urlTopico.length > 0) setTopicoFiltro(urlTopico);
        if (urlSubtopico.length > 0) setSubtopicoFiltro(urlSubtopico);
        if (urlTipoProva) setTipoProvaFiltro(urlTipoProva.split(",").map((s) => s.trim()));
        if (urlFaseNivel) setFaseNivelFiltro(urlFaseNivel.split(",").map((s) => s.trim()));
        if (urlAno) setAnoFiltro(urlAno.split(",").map((s) => s.trim()));
        if (urlTipo) setTipoFiltro(urlTipo.split(",").map((s) => s.trim()));
        if (urlDificuldade) setDificuldadeFiltro(urlDificuldade.split(",").map((s) => s.trim()));
        if (urlBusca) {
          setBusca(urlBusca.trim());
          setBuscaPronta(urlBusca.trim());
        }
        return;
      }

    }
  }, [userLoading, profile, profilePreferences]);

  // Estado de Seleção em Lote de Questões para Treino / Simulado
  const [escolhidas, setEscolhidas] = useState<Question[]>([]);
  const selectedIds = useMemo(() => new Set(escolhidas.map((q) => q.id)), [escolhidas]);
  const [modalSimuladoAberto, setModalSimuladoAberto] = useState<boolean>(false);
  const [reportQuestaoId, setReportQuestaoId] = useState<number | null>(null);

  // As duas perguntas de quem chega sem filtro, e o que já foi respondido nesta visita
  const [pulou, setPulou] = useState({ prova: false, assunto: false });
  const [conferidas, setConferidas] = useState<Record<number, RespostaConferida>>({});

  // Estado dos dados da página
  const [questoes, setQuestoes] = useState<Question[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [catalogTotal, setCatalogTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Facets dinâmicos carregados da API — começam vazios, como as demais
  // facets da página, e são preenchidos pelo primeiro retorno da API.
  // Antes, um snapshot antigo ficava visível antes do
  // carregamento e permanecia se a API falhasse.
  const [bancasDisponiveis, setBancasDisponiveis] = useState<{ name: string; count: number; categoria?: string }[]>([]);

  const [tiposProvaDisponiveis, setTiposProvaDisponiveis] = useState<{ id: string; label: string; count: number }[]>([]);

  const [fasesDisponiveis, setFasesDisponiveis] = useState<{ id: string; label: string; count: number }[]>([]);

  const [categoriaBancaFiltro, setCategoriaBancaFiltro] = useState<string>("Todas");
  const [tipoProvaFiltro, setTipoProvaFiltro] = useState<string[]>([VAL_TODOS]);
  const [faseNivelFiltro, setFaseNivelFiltro] = useState<string[]>([VAL_TODAS]);

  const [materiasDisponiveis, setMateriasDisponiveis] = useState<{ name: string; count: number }[]>([]);
  const [topicosDisponiveis, setTopicosDisponiveis] = useState<{ name: string; count: number }[]>([]);
  const [subtopicosDisponiveis, setSubtopicosDisponiveis] = useState<{ name: string; count: number }[]>([]);

  const [anosDisponiveis, setAnosDisponiveis] = useState<{ ano: number; label?: string; count: number }[]>([]);
  const [anoMin, setAnoMin] = useState<number>(1979);
  const [anoMax, setAnoMax] = useState<number>(2026);
  const [tiposDisponiveis, setTiposDisponiveis] = useState<{ id: string; label: string; count: number }[]>([]);
  const [dificuldadesDisponiveis, setDificuldadesDisponiveis] = useState<{ id: string; label: string; count: number }[]>([]);

  // As provas mais procuradas primeiro; depois, as que têm mais questões
  const bancasOrdenadas = useMemo(
    () =>
      bancasDisponiveis
        .filter((b) => b.name !== VAL_TODAS && !/n[ií]vel/i.test(b.name))
        .sort((a, b) => {
          const idxA = PRIORITIZED_BANCAS.indexOf(a.name);
          const idxB = PRIORITIZED_BANCAS.indexOf(b.name);
          if (idxA !== -1 && idxB !== -1) return idxA - idxB;
          if (idxA !== -1) return -1;
          if (idxB !== -1) return 1;
          return b.count - a.count;
        }),
    [bancasDisponiveis]
  );

  // Contadores derivados dos filtros
  const numBancas = numSelecionados(bancaFiltro, VAL_TODAS);
  const numMaterias = numSelecionados(materiaFiltro, VAL_TODAS);
  const numTopicos = numSelecionados(topicoFiltro, VAL_TODOS);
  const numSubtopicos = numSelecionados(subtopicoFiltro, VAL_TODOS);
  const numDificuldades = numSelecionados(dificuldadeFiltro, VAL_TODAS);

  // ============================================================
  // TOGGLE MULTI-SELECT COMPARTILHADO
  // - clicar no coringa ("Todas"/"Todos") → reseta a dimensão
  // - clicar num valor já selecionado → remove (volta ao coringa se esvaziar)
  // - clicar num valor novo → adiciona e remove o coringa
  // ============================================================
  const toggleFiltro = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    valor: string,
    valorCoringa: string
  ) => {
    setter((prev) => {
      if (valor === valorCoringa) return [valorCoringa];
      const semCoringa = prev.filter((v) => v !== valorCoringa);
      if (semCoringa.includes(valor)) {
        const next = semCoringa.filter((v) => v !== valor);
        return next.length > 0 ? next : [valorCoringa];
      }
      return [...semCoringa, valor];
    });
    setPage(1);
  };

  const handleSelectBanca = (b: string) => toggleFiltro(setBancaFiltro, b, VAL_TODAS);
  const handleSelectTipoProva = (tp: string) => toggleFiltro(setTipoProvaFiltro, tp, VAL_TODOS);
  const handleSelectFaseNivel = (f: string) => toggleFiltro(setFaseNivelFiltro, f, VAL_TODAS);
  const handleSelectMateria = (m: string) => toggleFiltro(setMateriaFiltro, m, VAL_TODAS);
  const handleSelectTopico = (t: string) => toggleFiltro(setTopicoFiltro, t, VAL_TODOS);
  const handleSelectSubtopico = (s: string) => toggleFiltro(setSubtopicoFiltro, s, VAL_TODOS);
  const handleSelectAno = (a: string) => toggleFiltro(setAnoFiltro, a, VAL_TODOS);
  const handleSelectTipo = (t: string) => toggleFiltro(setTipoFiltro, t, VAL_TODOS);
  const handleSelectDificuldade = (d: string) => toggleFiltro(setDificuldadeFiltro, d, VAL_TODAS);

  const limparFiltros = () => {
    setBancaFiltro([VAL_TODAS]);
    setCategoriaBancaFiltro("Todas");
    setTipoProvaFiltro([VAL_TODOS]);
    setFaseNivelFiltro([VAL_TODAS]);
    setMateriaFiltro([VAL_TODAS]);
    setTopicoFiltro([VAL_TODOS]);
    setSubtopicoFiltro([VAL_TODOS]);
    setAnoFiltro([VAL_TODOS]);
    setTipoFiltro([VAL_TODOS]);
    setDificuldadeFiltro([VAL_TODAS]);
    setBusca("");
    setLemaFiltro(null);
    setPulou({ prova: false, assunto: false });
    setPage(1);
  };

  // Carregamento de questões com parâmetros sincronizados
  useEffect(() => {
    if (userLoading || !initialFiltersReady) return;
    let ignore = false;
    let prefetchTimer: ReturnType<typeof setTimeout> | undefined;
    setLoadError(null);

    const params = new URLSearchParams({
      page: page.toString(),
      limit: "15",
    });

    if (categoriaBancaFiltro && categoriaBancaFiltro !== "Todas") {
      params.set("categoria_banca", categoriaBancaFiltro);
    }
    const tipoProvaParam = paramFromFiltro(tipoProvaFiltro);
    if (tipoProvaParam) params.set("tipo_prova", tipoProvaParam);
    const faseNivelParam = paramFromFiltro(faseNivelFiltro);
    if (faseNivelParam) params.set("fase_nivel", faseNivelParam);

    const bancaParam = paramFromFiltro(bancaFiltro);
    if (bancaParam) params.set("banca", bancaParam);
    const materiaParam = paramFromFiltro(materiaFiltro);
    if (materiaParam) params.set("materia", materiaParam);
    const topicoParam = paramFromFiltro(topicoFiltro);
    if (topicoParam) params.set("topico", topicoParam);
    subtopicoFiltro
      .filter((v) => v !== VAL_TODOS)
      .forEach((s) => params.append("subtopico", s));
    const anoParam = paramFromFiltro(anoFiltro);
    if (anoParam) params.set("ano", anoParam);
    const tipoParam = paramFromFiltro(tipoFiltro);
    if (tipoParam) params.set("tipo", tipoParam);
    const dificuldadeParam = paramFromFiltro(dificuldadeFiltro);
    if (dificuldadeParam) params.set("dificuldade", dificuldadeParam);
    // Se a busca começar com # e o resto for numérico, envia como filtro por ID
    const buscaTrim = buscaPronta;
    if (buscaTrim) {
      if (buscaTrim.startsWith("#") && /^\d+$/.test(buscaTrim.slice(1))) {
        params.set("id", buscaTrim.slice(1));
      } else {
        params.set("search", buscaTrim);
      }
    }
    if (lemaFiltro) params.set("lema", lemaFiltro);
    if (personalizationEnabled) {
      new URLSearchParams(profilePreferenceQuery).forEach((value, key) => params.set(key, value));
    }
    // Sem um plano que ordene a lista, as de marcar vêm antes das discursivas
    if (!tipoParam && !profilePreferenceQuery) params.set("prefer_tipo", "objetiva");
    const isUnfilteredQuery =
      categoriaBancaFiltro === "Todas" &&
      !tipoProvaParam &&
      !faseNivelParam &&
      !bancaParam &&
      !materiaParam &&
      !topicoParam &&
      subtopicoFiltro.every((v) => v === VAL_TODOS) &&
      !anoParam &&
      !tipoParam &&
      !dificuldadeParam &&
      !buscaTrim &&
      !lemaFiltro;


    const query = new URLSearchParams(params);
    query.delete("page");
    const identity = profile.id || profile.email || "guest";
    const scope = JSON.stringify([identity, profile.isGuest, query.toString(), retryCount]);
    if (pageCacheRef.current?.scope !== scope) {
      pageCacheRef.current?.cache.dispose();
      const cache = new QuestionPageCache<any>(async (targetPage, signal) => {
        const request = new URLSearchParams(query);
        request.set("page", String(targetPage));
        const res = await fetch(`/api/questions?${request.toString()}`, { signal });
        const data = await res.json();
        if (!res.ok || data.error || !Array.isArray(data.questoes)) {
          throw new Error("Não foi possível carregar as questões. Tente novamente.");
        }
        return data;
      });
      pageCacheRef.current = { scope, cache };
    }
    const cache = pageCacheRef.current.cache;
    setLoading(cache.peek(page) === undefined);
    cache.load(page)
      .then((data) => {
        if (!ignore) {
          if (data && data.questoes) {
            setQuestoes(data.questoes);
            const nextTotal = data.total || 0;
            setTotal(nextTotal);
            if (isUnfilteredQuery && nextTotal > 0) {
              setCatalogTotal(nextTotal);
            }
            setTotalPages(data.total_pages || 1);
            if (page < (data.total_pages || 1)) {
              // Let the current page paint before requesting the next 15.
              prefetchTimer = setTimeout(() => {
                void cache.load(page + 1).catch(() => {
                  // Background failure stays invisible; navigation retries it.
                });
              }, 250);
            }


            if (data.bancas && Array.isArray(data.bancas)) {
              setBancasDisponiveis(data.bancas);
            }
            if (data.tipos_prova && Array.isArray(data.tipos_prova)) {
              setTiposProvaDisponiveis(data.tipos_prova);
            }
            if (data.fases && Array.isArray(data.fases)) {
              setFasesDisponiveis(data.fases);
            }
            if (data.materias && Array.isArray(data.materias)) {
              setMateriasDisponiveis(data.materias);
            }
            if (data.topicos && Array.isArray(data.topicos)) {
              setTopicosDisponiveis(data.topicos);
            }
            if (data.subtopicos && Array.isArray(data.subtopicos)) {
              setSubtopicosDisponiveis(data.subtopicos);
            }
            if (data.anos && Array.isArray(data.anos)) {
              setAnosDisponiveis(data.anos);
            }
            if (data.ano_min) setAnoMin(data.ano_min);
            if (data.ano_max) setAnoMax(data.ano_max);
            if (data.tipos && Array.isArray(data.tipos)) {
              setTiposDisponiveis(data.tipos);
            }
            if (data.dificuldades && Array.isArray(data.dificuldades)) {
              setDificuldadesDisponiveis(data.dificuldades);
            }
          } else {
            setQuestoes([]);
            setTotal(0);
            setTotalPages(1);
          }
        }
      })
      .catch((err) => {
        if (ignore || err?.name === "AbortError") return;
        console.error("Erro ao carregar questões:", err);
        if (!ignore) {
          setLoadError("Não foi possível carregar as questões. Seus filtros foram mantidos.");
          setQuestoes([]);
          setTotal(0);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
      if (prefetchTimer !== undefined) clearTimeout(prefetchTimer);
    };
  }, [
    categoriaBancaFiltro,
    tipoProvaFiltro,
    faseNivelFiltro,
    bancaFiltro,
    materiaFiltro,
    topicoFiltro,
    subtopicoFiltro,
    anoFiltro,
    tipoFiltro,
    dificuldadeFiltro,
    buscaPronta,
    lemaFiltro,
    page,
    userLoading,
    initialFiltersReady,
    retryCount,
    personalizationEnabled,
    profilePreferenceQuery,
    profile.id,
    profile.email,
    profile.isGuest,
  ]);

  // O endereço acompanha os filtros: recarregar, voltar do treino ou mandar o link abre a mesma lista
  useEffect(() => {
    if (userLoading || !initialFiltersReady) return;
    const espera = setTimeout(() => {
      const p = new URLSearchParams();
      if (categoriaBancaFiltro !== "Todas") p.set("categoria_banca", categoriaBancaFiltro);
      for (const [nome, valor] of [
        ["banca", bancaFiltro], ["materia", materiaFiltro], ["topico", topicoFiltro], ["tipo_prova", tipoProvaFiltro],
        ["fase_nivel", faseNivelFiltro], ["ano", anoFiltro], ["tipo", tipoFiltro], ["dificuldade", dificuldadeFiltro],
      ] as const) {
        const junto = paramFromFiltro(valor);
        if (junto) p.set(nome, junto);
      }
      subtopicoFiltro.filter((v) => v !== VAL_TODOS).forEach((v) => p.append("subtopico", v));
      if (busca.trim()) p.set("search", busca.trim());
      if (lemaFiltro) p.set("lema", lemaFiltro);
      const nomes = [bancaFiltro, tipoProvaFiltro, materiaFiltro, topicoFiltro].map((v) => paramFromFiltro(v)).filter(Boolean).slice(0, 2);
      guardarFiltro({ href: `/questoes?${p}`, nome: nomes.join(", ").replace(/,(?=\S)/g, ", ") });
      if (page > 1) p.set("pagina", String(page));
      const consulta = p.toString();
      const endereco = `${window.location.pathname}${consulta ? `?${consulta}` : ""}`;
      if (endereco !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, "", endereco);
    }, 300);
    return () => clearTimeout(espera);
  }, [userLoading, initialFiltersReady, categoriaBancaFiltro, bancaFiltro, materiaFiltro, topicoFiltro, subtopicoFiltro, tipoProvaFiltro, faseNivelFiltro, anoFiltro, tipoFiltro, dificuldadeFiltro, busca, lemaFiltro, page]);

  const alternarNaTrilha = (q: Question) =>
    setEscolhidas((antes) => (antes.some((x) => x.id === q.id) ? antes.filter((x) => x.id !== q.id) : [...antes, q]));

  const paginaToda = questoes.length > 0 && questoes.every((q) => selectedIds.has(q.id));
  const alternarPagina = () =>
    setEscolhidas((antes) =>
      paginaToda ? antes.filter((x) => !questoes.some((q) => q.id === x.id)) : [...antes, ...questoes.filter((q) => !antes.some((x) => x.id === q.id))]
    );

  const buildPostFilters = () => {
    const subtopicosSelecionados = subtopicoFiltro.filter((v) => v !== VAL_TODOS);
    const buscaTrim = busca.trim();
    const buscaId = buscaTrim.startsWith("#") && /^\d+$/.test(buscaTrim.slice(1))
      ? buscaTrim.slice(1)
      : undefined;

    return {
      banca: paramFromFiltro(bancaFiltro) || undefined,
      materia: paramFromFiltro(materiaFiltro) || undefined,
      topico: paramFromFiltro(topicoFiltro) || undefined,
      subtopico: subtopicosSelecionados.length > 0 ? subtopicosSelecionados : undefined,
      categoria_banca: categoriaBancaFiltro !== "Todas" ? categoriaBancaFiltro : undefined,
      tipo_prova: paramFromFiltro(tipoProvaFiltro) || undefined,
      fase_nivel: paramFromFiltro(faseNivelFiltro) || undefined,
      ano: paramFromFiltro(anoFiltro) || undefined,
      tipo: paramFromFiltro(tipoFiltro) || undefined,
      dificuldade: paramFromFiltro(dificuldadeFiltro) || undefined,
      id: buscaId,
      search: !buscaId && buscaTrim ? buscaTrim : undefined,
      lema: lemaFiltro || undefined,
    };
  };

  // Carrega IDs completos de acordo com os filtros atuais
  const fetchFilteredIds = async (): Promise<number[]> => {
    const res = await fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filters: buildPostFilters(), limit: 100 }),
    }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    // Falhou é falhou: montar com as 15 da página entregava uma prova menor do que a pedida, sem avisar
    if (!Array.isArray(data?.questoes)) throw new Error("Não deu para buscar as questões do filtro. Tente de novo.");
    return data.questoes.map((q: { id: number }) => q.id);
  };

  // Iniciar Modo Treino Livre (sem timer rígido, com IA e gabarito imediato)
  const handleTreinarListaEstudo = async () => {
    if (selectedIds.size > 0) {
      const ids = escolhidas.map((q) => q.id);
      if (typeof window !== "undefined") {
        sessionStorage.setItem("lemmas_active_treino", JSON.stringify({
          modo: "treino",
          inicio: Date.now(),
          ids,
          nome: `Lista de Treino (${ids.length} selecionadas)`,
          totalQuestoes: ids.length,
          manterOrdem: true,
        }));
      }
      router.push(`/resolver?session=treino&total=${ids.length}`);
      return;
    }

    const activeFilters = buildPostFilters();

    if (typeof window !== "undefined") {
      sessionStorage.setItem("lemmas_active_treino", JSON.stringify({
        modo: "treino",
        inicio: Date.now(),
        filters: activeFilters,
        nome: `Treino Livre (${total.toLocaleString("pt-BR")} questões)`,
        totalQuestoes: total,
      }));
    }
    router.push(`/resolver?session=treino&total=${total}`);
  };

  const resumoFiltrosTexto = `${numBancas > 0 ? `Bancas: ${joinSelecionados(bancaFiltro, VAL_TODAS)}` : "Todas as bancas"}${
    numMaterias > 0 ? `, ${joinSelecionados(materiaFiltro, VAL_TODAS)}` : ""
  }${numTopicos > 0 ? `, ${joinSelecionados(topicoFiltro, VAL_TODOS)}` : ""}${
    numSubtopicos > 0 ? `, ${joinSelecionados(subtopicoFiltro, VAL_TODOS)}` : ""
  }`;

  // ============================================================
  // Questão aberta ao lado da lista
  // ============================================================
  const [abertaId, setAbertaId] = useState<number | null>(null);
  const [deFora, setDeFora] = useState<Question | null>(null);
  const [vaiParaUltima, setVaiParaUltima] = useState(false);
  const folhaRef = useRef<HTMLElement>(null);
  const [folhaNoCelular, abrirFolha] = useFolhaNoCelular(folhaRef);
  const indice = questoes.findIndex((q) => q.id === abertaId);
  const aberta = indice >= 0 ? questoes[indice] : deFora ?? (vaiParaUltima ? questoes[questoes.length - 1] : questoes[0]) ?? null;
  const lugar = aberta ? questoes.indexOf(aberta) : -1;
  const posicao = lugar >= 0 ? (page - 1) * POR_PAGINA + lugar + 1 : 0;

  const abrir = (q: Question, noCelular = true) => {
    setDeFora(questoes.some((x) => x.id === q.id) ? null : q);
    setAbertaId(q.id);
    folhaRef.current?.scrollTo({ top: 0 });
    // O voltar do aparelho fecha a questão em vez de sair da lista
    if (noCelular) abrirFolha();
  };
  const mudarPagina = (nova: number, ultima = false) => {
    setPage(nova);
    setAbertaId(null);
    setDeFora(null);
    setVaiParaUltima(ultima);
  };
  const andar = (passo: 1 | -1) => {
    const proxima = questoes[lugar + passo];
    if (proxima) abrir(proxima, false);
    else if (passo > 0 && page < totalPages) mudarPagina(page + 1);
    else if (passo < 0 && page > 1) mudarPagina(page - 1, true);
  };

  // ============================================================
  // Filtros da barra
  // ============================================================
  const semCoringa = (lista: string[]) => lista.filter((v) => v !== VAL_TODAS && v !== VAL_TODOS);
  const juntar = (nomes: string[]) =>
    nomes.length === 0 ? null : nomes.length <= 2 ? nomes.join(" e ") : `${nomes[0]} e mais ${nomes.length - 1}`;
  const comNome = (lista: { name: string; count: number }[]) =>
    lista.filter((x) => x.name !== VAL_TODAS && x.name !== VAL_TODOS).map((x) => ({ valor: x.name, nome: x.name, total: x.count }));
  // "Geometria Plana" é matéria e também o tópico das questões sem assunto mais fino
  const semRepetir = (opcoes: ReturnType<typeof comNome>, acima: { name: string }[]) =>
    opcoes.map((o) => (acima.some((x) => x.name === o.valor) ? { ...o, nome: `${o.nome}, em geral` } : o));
  const comRotulo = (lista: { id: string; label: string; count: number }[]) =>
    lista.filter((x) => x.id !== VAL_TODAS && x.id !== VAL_TODOS).map((x) => ({ valor: x.id, nome: x.label, total: x.count }));
  const rotulos = (lista: { id: string; label: string }[], ids: string[]) => ids.map((id) => lista.find((x) => x.id === id)?.label || id);

  const anosVisiveis = anosDisponiveis
    .filter((a) => a.ano > 0 && (a.count > 0 || anoFiltro.includes(a.ano.toString())))
    .map((a) => ({ valor: a.ano.toString(), nome: a.ano.toString(), total: a.count }));
  const nomeCategoria = CATEGORIAS.find(([id]) => id === categoriaBancaFiltro)?.[1];
  const maisFiltros = [
    ...semCoringa(anoFiltro),
    ...rotulos(tiposDisponiveis, semCoringa(tipoFiltro)),
    ...rotulos(tiposProvaDisponiveis, semCoringa(tipoProvaFiltro)),
    ...rotulos(fasesDisponiveis, semCoringa(faseNivelFiltro)),
  ];

  const assuntos: Assunto[] = [
    {
      id: "prova",
      nome: "Prova",
      vazio: "Todas",
      escolhido: juntar(semCoringa(bancaFiltro)) || (categoriaBancaFiltro !== "Todas" ? nomeCategoria || categoriaBancaFiltro : null),
      grupos: [{ opcoes: comNome(bancasOrdenadas), escolhidas: bancaFiltro, alternar: handleSelectBanca, procurar: "Procurar uma prova" }],
      topo: (
        <div className="at-seg" role="group" aria-label="Tipo de prova">
          {CATEGORIAS.map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={categoriaBancaFiltro === id}
              onClick={() => {
                setCategoriaBancaFiltro(id);
                setBancaFiltro([VAL_TODAS]);
                setPage(1);
              }}
            >
              {nome}
            </button>
          ))}
        </div>
      ),
      limpar: () => {
        setCategoriaBancaFiltro("Todas");
        handleSelectBanca(VAL_TODAS);
      },
    },
    {
      id: "assunto",
      nome: "Assunto",
      vazio: "Todos",
      escolhido: juntar([subtopicoFiltro, topicoFiltro, materiaFiltro].map(semCoringa).find((l) => l.length) || []),
      grupos: [
        { titulo: "Matéria", opcoes: comNome(materiasDisponiveis), escolhidas: materiaFiltro, alternar: handleSelectMateria },
        { titulo: "Tópico", opcoes: semRepetir(comNome(topicosDisponiveis), materiasDisponiveis), escolhidas: topicoFiltro, alternar: handleSelectTopico, procurar: "Procurar um tópico" },
        { titulo: "Subtópico", opcoes: semRepetir(comNome(subtopicosDisponiveis), topicosDisponiveis), escolhidas: subtopicoFiltro, alternar: handleSelectSubtopico, procurar: "Procurar um subtópico" },
      ],
      limpar: () => {
        setMateriaFiltro([VAL_TODAS]);
        setTopicoFiltro([VAL_TODOS]);
        setSubtopicoFiltro([VAL_TODOS]);
        setPage(1);
      },
    },
    {
      id: "dificuldade",
      nome: "Dificuldade",
      vazio: "Todas",
      escolhido: numDificuldades > 0 ? juntar(rotulos(dificuldadesDisponiveis, semCoringa(dificuldadeFiltro))) : null,
      grupos: [{ opcoes: comRotulo(dificuldadesDisponiveis), escolhidas: dificuldadeFiltro, alternar: handleSelectDificuldade }],
      limpar: () => handleSelectDificuldade(VAL_TODAS),
    },
    {
      id: "mais",
      nome: "Ano, formato e fase",
      vazio: "Todos",
      escolhido: juntar(maisFiltros),
      grupos: [
        { titulo: `Ano, de ${anoMin} a ${anoMax}`, opcoes: anosVisiveis, escolhidas: anoFiltro, alternar: handleSelectAno },
        { titulo: "Formato", opcoes: comRotulo(tiposDisponiveis), escolhidas: tipoFiltro, alternar: handleSelectTipo },
        { titulo: "Origem", opcoes: comRotulo(tiposProvaDisponiveis), escolhidas: tipoProvaFiltro, alternar: handleSelectTipoProva },
        { titulo: "Fase ou nível", opcoes: comRotulo(fasesDisponiveis), escolhidas: faseNivelFiltro, alternar: handleSelectFaseNivel },
      ],
      limpar: () => {
        setAnoFiltro([VAL_TODOS]);
        setTipoFiltro([VAL_TODOS]);
        setTipoProvaFiltro([VAL_TODOS]);
        setFaseNivelFiltro([VAL_TODAS]);
        setPage(1);
      },
    },
  ];
  const temFiltro = busca.trim() !== "" || lemaFiltro !== null || assuntos.some((a) => a.escolhido);
  const soProva = !busca.trim() && !lemaFiltro && assuntos.every((a) => a.id === "prova" || !a.escolhido);
  const semProva = !assuntos[0].escolhido;
  // Quem já tem um plano no perfil recebe a lista na ordem dele, sem perguntas.
  // Renderiza o seletor de prova já no primeiro paint com PROVAS_DO_COMECO para evitar CLS.
  const passo =
    perfilAtivoDescricao || !soProva ? null : semProva && !pulou.prova ? "prova" : !pulou.assunto && materiasDisponiveis.length > 2 ? "assunto" : null;
  const provasDoComeco = bancasDisponiveis.length
    ? [
        ...PROVAS_DO_COMECO.filter((nome) => bancasDisponiveis.some((b) => b.name === nome)).map((nome) => ({ valor: nome, nome })),
        ...(bancasDisponiveis.some((b) => b.categoria === OLIMPIADAS) ? [{ valor: OLIMPIADAS, nome: OLIMPIADAS }] : []),
      ]
    : [...PROVAS_DO_COMECO.map((nome) => ({ valor: nome, nome })), { valor: OLIMPIADAS, nome: OLIMPIADAS }];
  const plural = (n: number) => `${n.toLocaleString("pt-BR")} ${n === 1 ? "questão" : "questões"}`;

  return (
    <>
      <div className={f.cabeca}>
        <h1>Banco de questões</h1>
        {questoes.length > 0 && escolhidas.length === 0 && !passo && (
          <div className={f.lote}>
            <button type="button" className="at-contorno at-curto" onClick={handleTreinarListaEstudo}>
              Treinar todas
            </button>
            <button type="button" className="at-contorno at-curto" onClick={() => setModalSimuladoAberto(true)}>
              Montar simulado
            </button>
          </div>
        )}
      </div>
      {passo && (
        <Comecar
          passo={passo}
          esperando={loading}
          opcoes={passo === "prova" ? provasDoComeco : comNome(materiasDisponiveis)}
          aoEscolher={(valor) => {
            if (passo === "assunto") handleSelectMateria(valor);
            else if (valor === OLIMPIADAS) {
              setCategoriaBancaFiltro(OLIMPIADAS);
              setPage(1);
            } else handleSelectBanca(valor);
          }}
          aoPular={() => setPulou((antes) => ({ ...antes, [passo]: true }))}
        />
      )}
      <Filtros
        assuntos={assuntos}
        busca={
          <input
            type="search"
            className="at-entrada"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar no enunciado ou #número"
            aria-label="Buscar no enunciado, no assunto ou pelo número da questão"
            autoComplete="off"
          />
        }
      />
      <div className={f.resultado}>
        <p aria-live="polite">
          {loading && !questoes.length ? "Procurando questões." : loadError ? "" : <b>{plural(total)}</b>}
          {buscaPronta !== "" && <span className="at-apoio"> Busca: &ldquo;{buscaPronta}&rdquo;</span>}
        </p>
        {lemaFiltro && (
          <button type="button" className="at-texto" onClick={() => setLemaFiltro(null)}>
            Soltar o lema {lemaFiltro}
          </button>
        )}
        {temFiltro && (
          <button type="button" className="at-texto" onClick={limparFiltros}>
            Limpar filtros
          </button>
        )}
        {questoes.length > 0 && escolhidas.length > 0 && (
          <button type="button" className="at-texto" onClick={alternarPagina}>
            {paginaToda ? "Desmarcar a página" : "Selecionar a página"}
          </button>
        )}
        {perfilAtivoDescricao && (
          <p className={f.plano}>
            Todo o acervo, com prioridade para o seu plano: <strong>{perfilAtivoDescricao}</strong>.{" "}
            <button
              type="button"
              className="at-texto"
              onClick={() => {
                setPersonalizationEnabled(false);
                setPage(1);
              }}
            >
              Usar ordem padrão
            </button>
          </p>
        )}
      </div>

      {loadError ? (
        <div className={f.vazio} role="alert">
          <h2>{loadError}</h2>
          <button type="button" className="at-contorno" onClick={() => setRetryCount((count) => count + 1)}>
            Tentar de novo
          </button>
        </div>
      ) : questoes.length === 0 ? (
        loading ? (
          <div className={f.mesa} data-carregando="true" aria-busy="true" aria-label="Carregando questões">
            <div className={f.coluna}>
              <ul className={f.lista} aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <li key={n} className="animate-pulse">
                    <div className="p-4 space-y-2.5 min-h-[108px] border-b border-[var(--linha)]">
                      <div className="h-4 w-2/5 bg-[var(--leve)]" />
                      <div className="h-3.5 w-full bg-[var(--leve)]" />
                      <div className="h-3.5 w-3/4 bg-[var(--leve)]" />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <section className={f.folha} aria-hidden="true">
              <div className="p-6 space-y-4 min-h-[420px] animate-pulse">
                <div className="h-5 w-1/3 bg-[var(--leve)]" />
                <div className="h-4 w-full bg-[var(--leve)]" />
                <div className="h-4 w-11/12 bg-[var(--leve)]" />
                <div className="h-4 w-4/5 bg-[var(--leve)]" />
                <div className="space-y-2.5 pt-4">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} className="h-11 w-full bg-[var(--leve)]" />
                  ))}
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div className={f.vazio}>
            <h2>Nenhuma questão combina com esses filtros.</h2>
            <p>Solte a dificuldade, o ano ou o formato, ou comece de novo.</p>
            <button type="button" className="at-contorno" onClick={limparFiltros}>
              {catalogTotal > 0 ? `Ver todas as ${catalogTotal.toLocaleString("pt-BR")} questões` : "Ver todas as questões"}
            </button>
          </div>
        )
      ) : (
        <div className={f.mesa} data-carregando={loading || undefined} data-trilha={escolhidas.length > 0 || undefined}>
          <div className={f.coluna}>
            <ul className={f.lista} aria-label="Questões">
              {questoes.map((q) => (
                <li key={q.id} data-aberta={q === aberta || undefined}>
                  <label className={f.marca}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(q.id)}
                      onChange={() => alternarNaTrilha(q)}
                      aria-label={`Selecionar ${nomeDaProva(q)}, ${q.topico || q.materia}`}
                    />
                    <i />
                  </label>
                  <button type="button" aria-current={q === aberta || undefined} onClick={() => abrir(q)}>
                    <span className={f.miolo}>
                      <span>
                        <b>{nomeDaProva(q)}</b>
                        <span>
                          <ProsaLema texto={q.topico || q.materia} />
                        </span>
                      </span>
                      {conferidas[q.id] ? <span className={f.feita}>{conferidas[q.id].acertou ? "Certa" : "Errada"}</span> : <Dificuldade nivel={q.dificuldade} />}
                    </span>
                    <span className={`at-corte ${f.trecho}`}>
                      <Enunciado texto={resumirEnunciado(q.enunciado)} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {totalPages > 1 && (
              <nav className={f.paginas} aria-label="Páginas">
                <button type="button" className="at-contorno at-curto" disabled={page === 1} onClick={() => mudarPagina(Math.max(1, page - 1))}>
                  Anterior
                </button>
                <span>
                  Página {page.toLocaleString("pt-BR")} de {totalPages.toLocaleString("pt-BR")}
                </span>
                <button
                  type="button"
                  className="at-contorno at-curto"
                  disabled={page === totalPages}
                  onClick={() => mudarPagina(Math.min(totalPages, page + 1))}
                >
                  Próxima
                </button>
              </nav>
            )}
          </div>

          <section ref={folhaRef} className={f.folha} data-aberta={folhaNoCelular || undefined} aria-label="Questão aberta">
            {aberta && (
              <FolhaQuestao
                key={aberta.id}
                q={aberta}
                naTrilha={selectedIds.has(aberta.id)}
                aoAlternarTrilha={() => alternarNaTrilha(aberta)}
                aoReportar={() => setReportQuestaoId(aberta.id)}
                temConta={isAuthenticated || userLoading}
                conferida={conferidas[aberta.id]}
                aoConferir={(resposta) => setConferidas((antes) => ({ ...antes, [aberta.id]: resposta }))}
                convidar={Object.keys(conferidas)[0] === String(aberta.id) && Object.keys(conferidas).length === 1}
                aoProxima={posicao > 0 && posicao < total ? () => andar(1) : undefined}
                topo={
                  <div className={f.folhaTopo}>
                    <button type="button" className={`at-texto ${f.volta}`} onClick={() => window.history.back()}>
                      Voltar à lista
                    </button>
                    <span className="whitespace-nowrap">{posicao ? `${posicao.toLocaleString("pt-BR")} de ${total.toLocaleString("pt-BR")}` : "Da sua seleção"}</span>
                    <button type="button" className="at-ic" aria-label="Questão anterior" disabled={posicao === 1} onClick={() => andar(-1)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M15 5l-7 7 7 7" />
                      </svg>
                    </button>
                    <button type="button" className="at-ic" aria-label="Próxima questão" disabled={posicao === total} onClick={() => andar(1)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                }
              />
            )}
          </section>
        </div>
      )}

      {escolhidas.length > 0 && !folhaNoCelular && (
        <Trilha
          questoes={escolhidas}
          atual={aberta?.id ?? null}
          aoAbrir={(q) => abrir(q)}
          aoTirar={(id) => setEscolhidas((antes) => antes.filter((q) => q.id !== id))}
          aoLimpar={() => setEscolhidas([])}
          aoTreinar={handleTreinarListaEstudo}
          aoSimular={() => setModalSimuladoAberto(true)}
        />
      )}

      <CriarSimuladoModal
        isOpen={modalSimuladoAberto}
        onClose={() => setModalSimuladoAberto(false)}
        selectedIds={escolhidas.map((q) => q.id)}
        totalFiltradas={total}
        filtrosAtivosResumo={resumoFiltrosTexto}
        onFetchFilteredIds={fetchFilteredIds}
      />
      <ReportarQuestaoModal isOpen={reportQuestaoId !== null} onClose={() => setReportQuestaoId(null)} questaoId={reportQuestaoId} origem="questoes" />
    </>
  );
}
