"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Janela } from "@/components/atlas/Janela";

const DEFAULT_QUESTION_COUNT = 20;

export interface SimuladoConfig {
  modo: "simulado";
  ids: number[];
  tempoTotalSegundos: number;
  tempoPorQuestaoSegundos?: number;
  nome?: string;
  totalQuestoes: number;
  simuladoId?: string;
}

interface CriarSimuladoModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedIds: number[];
  totalFiltradas: number;
  filtrosAtivosResumo?: string;
  onFetchFilteredIds?: () => Promise<number[]>;
}

export function CriarSimuladoModal({
  isOpen,
  onClose,
  selectedIds,
  totalFiltradas,
  filtrosAtivosResumo,
  onFetchFilteredIds,
}: CriarSimuladoModalProps) {
  const router = useRouter();
  const timeModeGroup = useId();

  // Modo de tempo: "por_questao" ou "total_fixo"
  const [tipoTempo, setTipoTempo] = useState<"por_questao" | "total_fixo">("por_questao");

  // Minutos e segundos por questão (padrão 1m 30s = 90s)
  const [minutosPorQuestao, setMinutosPorQuestao] = useState<number>(1);
  const [segundosPorQuestao, setSegundosPorQuestao] = useState<number>(30);

  // Tempo total direto em minutos (padrão 60 min)
  const [tempoTotalMinutos, setTempoTotalMinutos] = useState<number>(60);

  // Origem das questões: "selecionadas" ou "todas_filtradas"
  const [origemQuestoes, setOrigemQuestoes] = useState<"selecionadas" | "todas_filtradas">(
    selectedIds.length > 0 ? "selecionadas" : "todas_filtradas"
  );

  // Limite de questões (opcional, para não fazer 200 de uma vez)
  const [quantidadeDesejada, setQuantidadeDesejada] = useState<number>(
    selectedIds.length > 0 ? selectedIds.length : (totalFiltradas > 0 ? Math.min(DEFAULT_QUESTION_COUNT, totalFiltradas) : 0)
  );

  // O que está sendo digitado: dá para apagar o campo e escrever outro número
  const [digitando, setDigitando] = useState<{ campo: "quantidade" | "minutos"; texto: string } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wasOpenRef = useRef(false);
  const hasSyncedInitialCountRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      hasSyncedInitialCountRef.current = false;
      return;
    }

    // Reopening or receiving the first non-zero total restores defaults without overwriting manual clearing to 0.
    const shouldSync = !wasOpenRef.current || (!hasSyncedInitialCountRef.current && totalFiltradas > 0);
    wasOpenRef.current = true;
    if (!shouldSync) return;

    if (selectedIds.length > 0 || totalFiltradas > 0) {
      hasSyncedInitialCountRef.current = true;
    }

    setOrigemQuestoes(selectedIds.length > 0 ? "selecionadas" : "todas_filtradas");
    setQuantidadeDesejada(selectedIds.length > 0
      ? selectedIds.length
      : (totalFiltradas > 0 ? Math.min(DEFAULT_QUESTION_COUNT, totalFiltradas) : 0));
  }, [isOpen, selectedIds.length, totalFiltradas]);

  if (!isOpen) return null;

  const totalEfetivoQuestoes = origemQuestoes === "selecionadas" 
    ? (selectedIds.length || 1) 
    : Math.min(quantidadeDesejada, totalFiltradas);

  // Cálculo do tempo total em segundos
  const segundosPorQuestaoTotal = (minutosPorQuestao * 60) + segundosPorQuestao;
  const tempoFinalSegundos = tipoTempo === "por_questao"
    ? totalEfetivoQuestoes * segundosPorQuestaoTotal
    : tempoTotalMinutos * 60;

  const horasFinais = Math.floor(tempoFinalSegundos / 3600);
  const minutosFinaisRestantes = Math.floor((tempoFinalSegundos % 3600) / 60);
  const segundosFinaisRestantes = tempoFinalSegundos % 60;

  const formatTempoCalculado = () => {
    const parts = [];
    if (horasFinais > 0) parts.push(`${horasFinais} h`);
    if (minutosFinaisRestantes > 0 || horasFinais === 0) parts.push(`${minutosFinaisRestantes} min`);
    if (segundosFinaisRestantes > 0) parts.push(`${segundosFinaisRestantes} s`);
    return parts.join(" ");
  };

  const handlePresetTempoQuestao = (m: number, s: number) => {
    setMinutosPorQuestao(m);
    setSegundosPorQuestao(s);
  };

  const handlePresetTempoTotal = (m: number) => {
    setTempoTotalMinutos(m);
  };

  const handleIniciarSimulado = async () => {
    setLoading(true);
    setError(null);

    try {
      let idsFinais: number[] = [];

      if (origemQuestoes === "selecionadas") {
        if (selectedIds.length === 0) {
          setError("Selecione ao menos 1 questão ou use as questões filtradas.");
          setLoading(false);
          return;
        }
        idsFinais = [...selectedIds];
      } else {
        if (onFetchFilteredIds) {
          const idsCarregados = await onFetchFilteredIds();
          idsFinais = idsCarregados.slice(0, quantidadeDesejada);
        } else {
          setError("Não foi possível carregar os IDs das questões filtradas.");
          setLoading(false);
          return;
        }
      }

      if (idsFinais.length === 0) {
        setError("Nenhuma questão encontrada para este simulado.");
        setLoading(false);
        return;
      }

      let data: { questions?: { id: number }[]; simuladoId?: string } = {};
      let res: Response | null = null;

      try {
        res = await fetch("/api/simulados/criar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ids: idsFinais,
            quantidade: idsFinais.length,
            comTempo: true,
            tempoTotalSegundos: Math.max(60, tempoFinalSegundos),
            tempoPorQuestaoSegundos: tipoTempo === "por_questao" ? segundosPorQuestaoTotal : undefined,
          }),
        });

        if (res.ok) {
          data = await res.json();
        }
      } catch (e) {
        console.warn("Aviso ao criar simulado via API:", e);
      }

      const simuladoIdFinal = data.simuladoId || crypto.randomUUID();
      const idsConfig = data.questions && data.questions.length > 0
        ? data.questions.map((q) => q.id)
        : idsFinais;

      const config: SimuladoConfig = {
        modo: "simulado",
        ids: idsConfig,
        tempoTotalSegundos: Math.max(60, tempoFinalSegundos),
        tempoPorQuestaoSegundos: tipoTempo === "por_questao" ? segundosPorQuestaoTotal : undefined,
        nome: `Simulado (${idsConfig.length} questões)`,
        totalQuestoes: idsConfig.length,
        simuladoId: simuladoIdFinal,
      };

      if (typeof window !== "undefined") {
        sessionStorage.setItem("lemmas_active_simulado", JSON.stringify(config));
      }

      onClose();
      router.push(`/resolver?session=simulado&total=${idsConfig.length}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao preparar simulado.";
      setError(msg);
      setLoading(false);
    }
  };

  const quantas = (n: number) => `${n.toLocaleString("pt-BR")} ${n === 1 ? "questão" : "questões"}`;

  return (
    <Janela titulo="Montar simulado" aoFechar={onClose} travada={loading} largura={620}>
      <div className="grid gap-7 pt-5">
        <fieldset>
          <legend className="pb-2 font-semibold">Quais questões</legend>
          <label className={`at-opcao ${selectedIds.length === 0 ? "opacity-50" : ""}`}>
            <input
              type="radio"
              name={`${timeModeGroup}-origem`}
              checked={origemQuestoes === "selecionadas"}
              disabled={selectedIds.length === 0}
              onChange={() => setOrigemQuestoes("selecionadas")}
            />
            <span>
              <b>As que você selecionou</b>
              <span className="block text-apoio">{selectedIds.length ? quantas(selectedIds.length) : "Marque questões na lista para usar esta opção."}</span>
            </span>
          </label>
          <label className="at-opcao">
            <input
              type="radio"
              name={`${timeModeGroup}-origem`}
              checked={origemQuestoes === "todas_filtradas"}
              onChange={() => setOrigemQuestoes("todas_filtradas")}
            />
            <span>
              <b>As do filtro atual</b>
              <span className="block text-apoio">
                {filtrosAtivosResumo || "Os filtros da lista"}, {quantas(totalFiltradas)}
              </span>
            </span>
          </label>
          {origemQuestoes === "todas_filtradas" && totalFiltradas > 1 && (
            <label className="mt-2 flex flex-wrap items-center gap-3 pl-8">
              Usar
              <input
                type="number"
                min={1}
                max={Math.min(totalFiltradas, 100)}
                value={digitando?.campo === "quantidade" ? digitando.texto : quantidadeDesejada}
                onChange={(e) => {
                  setDigitando({ campo: "quantidade", texto: e.target.value });
                  const n = parseInt(e.target.value);
                  if (n >= 1) setQuantidadeDesejada(Math.min(n, totalFiltradas, 100));
                }}
                onBlur={() => setDigitando(null)}
                className="at-entrada !w-24 tabular-nums"
              />
              questões, até 100
            </label>
          )}
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className="pb-3 font-semibold">Quanto tempo</legend>
          <div className="at-seg">
            <label>
              <input type="radio" name={`${timeModeGroup}-tempo`} checked={tipoTempo === "por_questao"} onChange={() => setTipoTempo("por_questao")} />
              Por questão
            </label>
            <label>
              <input type="radio" name={`${timeModeGroup}-tempo`} checked={tipoTempo === "total_fixo"} onChange={() => setTipoTempo("total_fixo")} />
              Prova inteira
            </label>
          </div>

          {tipoTempo === "por_questao" ? (
            <>
              <div className="at-seg flex-wrap" role="group" aria-label="Tempos prontos">
                {[
                  { m: 1, s: 30, label: "1:30" },
                  { m: 2, s: 0, label: "2:00" },
                  { m: 3, s: 0, label: "3:00" },
                  { m: 4, s: 0, label: "4:00" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={minutosPorQuestao === preset.m && segundosPorQuestao === preset.s}
                    onClick={() => handlePresetTempoQuestao(preset.m, preset.s)}
                    className="tabular-nums"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <label className="at-campo" htmlFor={`${timeModeGroup}-minutos`}>
                  Minutos
                  <input
                    id={`${timeModeGroup}-minutos`}
                    type="number"
                    min={0}
                    max={15}
                    value={minutosPorQuestao}
                    onChange={(e) => setMinutosPorQuestao(Math.max(0, parseInt(e.target.value) || 0))}
                    className="at-entrada tabular-nums"
                  />
                </label>
                <label className="at-campo" htmlFor={`${timeModeGroup}-segundos`}>
                  Segundos
                  <input
                    id={`${timeModeGroup}-segundos`}
                    type="number"
                    min={0}
                    max={59}
                    step={15}
                    value={segundosPorQuestao}
                    onChange={(e) => setSegundosPorQuestao(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                    className="at-entrada tabular-nums"
                  />
                </label>
              </div>
            </>
          ) : (
            <>
              <div className="at-seg flex-wrap" role="group" aria-label="Tempos prontos">
                {[
                  { m: 45, label: "45 min" },
                  { m: 60, label: "1 h" },
                  { m: 90, label: "1 h 30" },
                  { m: 120, label: "2 h" },
                ].map((preset) => (
                  <button key={preset.m} type="button" aria-pressed={tempoTotalMinutos === preset.m} onClick={() => handlePresetTempoTotal(preset.m)}>
                    {preset.label}
                  </button>
                ))}
              </div>
              <label className="at-campo" htmlFor={`${timeModeGroup}-duracao-livre`}>
                Minutos de prova
                <input
                  id={`${timeModeGroup}-duracao-livre`}
                  type="number"
                  min={5}
                  max={360}
                  value={digitando?.campo === "minutos" ? digitando.texto : tempoTotalMinutos}
                  onChange={(e) => {
                    setDigitando({ campo: "minutos", texto: e.target.value });
                    const n = parseInt(e.target.value);
                    if (n >= 1) setTempoTotalMinutos(Math.max(5, Math.min(n, 360)));
                  }}
                  onBlur={() => setDigitando(null)}
                  className="at-entrada tabular-nums"
                />
              </label>
            </>
          )}
        </fieldset>

        <p>
          <b>
            {quantas(totalEfetivoQuestoes)} em {formatTempoCalculado()}.
          </b>{" "}
          O relógio é um só para a prova inteira, então você pode pular e voltar. As dicas e o gabarito só abrem depois da entrega.
        </p>

        {error && (
          <p className="at-aviso" data-erro role="alert">
            {error}
          </p>
        )}

        <button type="button" onClick={handleIniciarSimulado} disabled={loading || totalEfetivoQuestoes === 0} className="at-botao at-largo">
          {loading ? "Preparando a prova" : "Começar agora"}
        </button>
      </div>
    </Janela>
  );
}
