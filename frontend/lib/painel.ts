/**
 * Painel Atlas: transforma respostas e revisões do aluno em pontos no mapa.
 * Funções puras, sem rede e sem React, para rodar igual na API, na tela e nos testes.
 */

export const AREAS = ["Álgebra", "Geometria", "Trigonometria", "Cálculo", "Combinatória", "Aritmética"] as const;
export type Area = (typeof AREAS)[number];

/** Teto por resposta: aba esquecida aberta não vira tempo de estudo. */
export const TETO_SEGUNDOS = 900;
/** Uma sessão de revisão não passa disso, mesmo com fila acumulada. */
export const MAX_REVISAO = 20;

const semAcento = (texto?: string | null) =>
  (texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Agrupa as matérias do banco nas 6 áreas do mapa. A ordem das regras importa. */
export function areaDaMateria(materia?: string | null, topico?: string | null): Area {
  const m = semAcento(materia);
  const t = semAcento(topico);
  const tem = (onde: string, ...palavras: string[]) => palavras.some((p) => onde.includes(p));

  if (tem(m, "calculo", "algebra linear", "limite", "derivada", "integral") || tem(t, "calculo", "algebra linear", "integral", "derivada")) return "Cálculo";
  if (tem(m, "trigonometria") || tem(t, "trigono")) return "Trigonometria";
  if (tem(m, "geometria", "analitica") || tem(t, "geometria")) return "Geometria";
  if (tem(m, "combinatoria", "probabilidade", "estatistica", "logica") || tem(t, "combinatoria", "probabilidade", "estatistica", "logica")) return "Combinatória";
  if (tem(m, "algebra", "funcoes", "polinomios", "complexos") || tem(t, "funcao", "polinomio", "complexo")) return "Álgebra";
  return "Aritmética";
}

export type TipoErro = "conta" | "leitura" | "conceito";

/** Usa o tipo gravado quando existe. Sem ele, estima pelo tempo gasto. */
export function tipoDoErro(tipoGravado: string | null | undefined, segundos: number): TipoErro {
  const tipo = semAcento(tipoGravado);
  if (/conta_sinal|calculo|algebra|sinal/.test(tipo)) return "conta";
  if (/interpretacao|enunciado|leitura/.test(tipo)) return "leitura";
  if (/conceitual|axioma|teorema|lacuna/.test(tipo)) return "conceito";
  if (segundos < 35) return "leitura";
  return segundos > 180 ? "conta" : "conceito";
}

const FORMATO_DIA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });

/** Dia no fuso de Brasília (AAAA-MM-DD). O servidor roda em UTC e viraria o dia às 21h. */
export const diaBrasilia = (data: Date): string => FORMATO_DIA.format(data);

/** Dias de `de` até `ate`, ambos AAAA-MM-DD. Negativo quando `ate` já passou. */
export function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate.slice(0, 10)}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000);
}

export interface TentativaBruta {
  questao_id: number;
  data_hora: string | null;
  tempo_segundos: number | null;
  acertou: number | null;
  tipo_erro: string | null;
  materia?: string | null;
  topico?: string | null;
}

export interface RevisaoBruta {
  item_id: number;
  repeticoes: number | null;
  proxima_revisao: string | null;
}

export interface QuestaoResumo {
  id: number;
  banca: string | null;
  ano: number | null;
  materia: string | null;
  topico: string | null;
  resumo: string;
  figura: string | null;
}

export interface Ponto {
  id: number;
  area: Area;
  fonte: string;
  resumo: string;
  figura: string | null;
  /** Dias até voltar. 0 é hoje, negativo já passou do dia. */
  volta: number;
  certa: boolean;
  segundos: number | null;
  /** Dias desde a última resposta. */
  respondidaHa: number | null;
  vezes: number;
}

export interface Resposta {
  id: number;
  resumo: string;
  certa: boolean;
  ha: number;
}

export interface DadosPainel {
  autenticado: boolean;
  total: number;
  certas: number;
  tempoMedio: number | null;
  sequencia: number;
  areas: { area: Area; respostas: number; certas: number }[];
  erros: Record<TipoErro, number>;
  pontos: Ponto[];
  ultimas: Resposta[];
}

export const PAINEL_VAZIO: DadosPainel = {
  autenticado: false,
  total: 0,
  certas: 0,
  tempoMedio: null,
  sequencia: 0,
  areas: AREAS.map((area) => ({ area, respostas: 0, certas: 0 })),
  erros: { conta: 0, leitura: 0, conceito: 0 },
  pontos: [],
  ultimas: [],
};

export function fonteDaQuestao(q: Pick<QuestaoResumo, "banca" | "ano" | "topico" | "materia">): string {
  const prova = [q.banca, q.ano].filter(Boolean).join(" ");
  return [prova, q.topico || q.materia].filter(Boolean).join(", ") || "Questão do banco";
}

/** Dias seguidos com resposta. Vale até o fim do dia seguinte ao último estudo. */
export function diasSeguidos(dias: Set<string>, hoje: string): number {
  const recua = (dia: string) => new Date(Date.parse(`${dia}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  let dia = dias.has(hoje) ? hoje : recua(hoje);
  let total = 0;
  for (; dias.has(dia); dia = recua(dia)) total++;
  return total;
}

/** Monta o painel. `tentativas` vem da mais recente para a mais antiga. */
export function montarPainel(entrada: {
  tentativas: TentativaBruta[];
  revisoes: RevisaoBruta[];
  questoes: QuestaoResumo[];
  total: number;
  certas: number;
  tempoMedio: number | null;
  agora: Date;
}): DadosPainel {
  const { tentativas, revisoes, questoes, total, certas, tempoMedio, agora } = entrada;
  const hoje = diaBrasilia(agora);
  const porId = new Map(questoes.map((q) => [q.id, q]));
  const diaDa = (t: TentativaBruta) => (t.data_hora ? diaBrasilia(new Date(t.data_hora)) : null);

  const areas = new Map(AREAS.map((area) => [area, { area, respostas: 0, certas: 0 }]));
  const erros: Record<TipoErro, number> = { conta: 0, leitura: 0, conceito: 0 };
  const ultimaDa = new Map<number, TentativaBruta>();
  const vezes = new Map<number, number>();
  const dias = new Set<string>();

  for (const t of tentativas) {
    const area = areas.get(areaDaMateria(t.materia, t.topico))!;
    area.respostas++;
    if (t.acertou === 1) area.certas++;
    else erros[tipoDoErro(t.tipo_erro, t.tempo_segundos || 0)]++;
    if (!ultimaDa.has(t.questao_id)) ultimaDa.set(t.questao_id, t);
    vezes.set(t.questao_id, (vezes.get(t.questao_id) || 0) + 1);
    const dia = diaDa(t);
    if (dia) dias.add(dia);
  }

  const pontos = revisoes.flatMap((r): Ponto[] => {
    const q = porId.get(r.item_id);
    if (!q || !r.proxima_revisao) return [];
    const ultima = ultimaDa.get(q.id);
    const dia = ultima && diaDa(ultima);
    return [{
      id: q.id,
      area: areaDaMateria(q.materia, q.topico),
      fonte: fonteDaQuestao(q),
      resumo: q.resumo,
      figura: q.figura,
      volta: diasEntre(hoje, r.proxima_revisao),
      // Sem a tentativa à mão, o próprio SM-2 conta: errar zera as repetições.
      certa: ultima ? ultima.acertou === 1 : (r.repeticoes || 0) > 0,
      segundos: ultima?.tempo_segundos ?? null,
      respondidaHa: dia ? diasEntre(dia, hoje) : null,
      vezes: vezes.get(q.id) || 0,
    }];
  });

  const ultimas = tentativas.slice(0, 6).flatMap((t): Resposta[] => {
    const q = porId.get(t.questao_id);
    const dia = diaDa(t);
    return q && dia ? [{ id: q.id, resumo: q.resumo, certa: t.acertou === 1, ha: diasEntre(dia, hoje) }] : [];
  });

  return { autenticado: true, total, certas, tempoMedio, sequencia: diasSeguidos(dias, hoje), areas: [...areas.values()], erros, pontos, ultimas };
}

/**
 * Revisão de hoje: as que esperam há mais tempo, até o teto da sessão,
 * na ordem do traço (área por área, de cima para baixo no mapa).
 */
export function rotaDeHoje(pontos: Ponto[]): Ponto[] {
  return pontos
    .filter((p) => p.volta <= 0)
    .sort((a, b) => a.volta - b.volta)
    .slice(0, MAX_REVISAO)
    .sort((a, b) => AREAS.indexOf(a.area) - AREAS.indexOf(b.area) || a.volta - b.volta);
}

/** O que volta primeiro, quando não há nada para hoje: "Amanhã voltam 2 questões, de Álgebra e Geometria." */
export function proximaVolta(pontos: Ponto[]): string {
  const futuras = pontos.filter((p) => p.volta > 0);
  if (!futuras.length) return "A próxima volta aparece aqui no dia certo.";
  const dia = Math.min(...futuras.map((p) => p.volta));
  const doDia = futuras.filter((p) => p.volta === dia);
  const areas = AREAS.filter((a) => doDia.some((p) => p.area === a));
  const lista = areas.length > 1 ? `${areas.slice(0, -1).join(", ")} e ${areas[areas.length - 1]}` : areas[0];
  return `${dia === 1 ? "Amanhã" : `Em ${dia} dias`} ${doDia.length === 1 ? "volta 1 questão" : `voltam ${doDia.length} questões`}${lista ? `, de ${lista}` : ""}.`;
}

/** Minutos previstos, pelo tempo que o aluno levou da última vez em cada questão. */
export function minutosPrevistos(pontos: Ponto[], tempoMedio: number | null): number {
  const soma = pontos.reduce((s, p) => s + Math.min(TETO_SEGUNDOS, p.segundos || tempoMedio || 180), 0);
  return Math.max(1, Math.round(soma / 60));
}

/** Menos respostas que isso numa área é acaso, não ponto fraco. */
const MIN_POR_AREA = 3;

/** A área em que o aluno mais erra. Nula enquanto não há duas áreas para comparar ou nenhum erro nelas. */
export function areaMaisFraca(areas: DadosPainel["areas"]): { area: Area; taxa: number } | null {
  const medidas = areas.filter((a) => a.respostas >= MIN_POR_AREA).map((a) => ({ area: a.area, taxa: Math.round((a.certas / a.respostas) * 100) }));
  if (medidas.length < 2) return null;
  const [pior, seguinte] = medidas.sort((a, b) => a.taxa - b.taxa);
  return pior.taxa < seguinte.taxa ? pior : null;
}

/** Três questões novas, começando pela área em que o aluno mais erra. */
export function escolherNovas<Q extends { id: number; materia?: string | null; topico?: string | null }>(
  candidatas: Q[],
  painel: DadosPainel,
): Q[] {
  const feitas = new Set([...painel.pontos.map((p) => p.id), ...painel.ultimas.map((r) => r.id)]);
  const livres = candidatas.filter((q) => !feitas.has(q.id));
  const acerto = (a: DadosPainel["areas"][number]) => (a.respostas ? a.certas / a.respostas : 2);
  const ordem = [...painel.areas].sort((a, b) => acerto(a) - acerto(b)).map((a) => a.area);
  const umaPorArea = ordem.flatMap((area) => livres.find((q) => areaDaMateria(q.materia, q.topico) === area) ?? []);
  return [...new Set([...umaPorArea, ...livres])].slice(0, 3);
}

export interface Coluna {
  nome: string;
  cabe: (volta: number) => boolean;
}

export const COLUNAS: Coluna[] = [
  { nome: "Hoje", cabe: (d) => d <= 0 },
  { nome: "Amanhã", cabe: (d) => d === 1 },
  { nome: "2 a 7 dias", cabe: (d) => d > 1 && d < 8 },
  { nome: "8 a 15 dias", cabe: (d) => d > 7 && d < 16 },
  { nome: "Depois", cabe: (d) => d > 15 },
];

export const COLUNAS_ESTREITAS: Coluna[] = [
  { nome: "Hoje", cabe: (d) => d <= 0 },
  { nome: "Até 7 dias", cabe: (d) => d > 0 && d < 8 },
  { nome: "Depois", cabe: (d) => d > 7 },
];

const TOPO = 44;
const PASSO_X = 40;
const PASSO_Y = 38;
const MAX_LINHAS = 4;
const ONDA = [0, 13, 4, 16];

export interface Mapa {
  estreito: boolean;
  altura: number;
  colunas: { nome: string; x: number }[];
  faixas: { area: Area; y: number }[];
  pontos: { ponto: Ponto; x: number; y: number }[];
  /** Células cheias: quantas questões ficaram de fora do desenho. */
  sobras: { x: number; y: number; area: Area; coluna: string; pontos: Ponto[] }[];
}

/** Posição de cada ponto: linha é a área, coluna é quando a questão volta. */
export function desenharMapa(pontos: Ponto[], largura: number): Mapa {
  const estreito = largura < 620;
  const definicao = estreito ? COLUNAS_ESTREITAS : COLUNAS;
  const margem = estreito ? 0 : 172;
  // Hoje é onde o aluno age e onde a fila acumula, então ganha o dobro do espaço.
  const fatia = (largura - margem) / (definicao.length + 1);
  const colunas = definicao.map((c, i) => ({ nome: c.nome, x: margem + (i ? i + 1 : 0) * fatia }));
  const porLinha = definicao.map((_, i) => Math.max(1, Math.floor((fatia * (i ? 1 : 2) - 14) / PASSO_X)));

  const mapa: Mapa = { estreito, altura: 0, colunas, faixas: [], pontos: [], sobras: [] };
  let y = TOPO;
  AREAS.forEach((area, a) => {
    const respiro = estreito ? 38 : 16;
    const daArea = pontos.filter((p) => p.area === area);
    let linhas = 1;
    mapa.faixas.push({ area, y });
    definicao.forEach((coluna, c) => {
      const cabem = porLinha[c] * MAX_LINHAS;
      const naCelula = daArea.filter((p) => coluna.cabe(p.volta)).sort((p, q) => p.volta - q.volta);
      const lugar = (i: number) => ({
        x: colunas[c].x + 26 + (i % porLinha[c]) * PASSO_X,
        y: y + respiro + 16 + Math.floor(i / porLinha[c]) * PASSO_Y + (porLinha[c] > 1 ? ONDA[(i + a) % 4] : 0),
      });
      const visiveis = naCelula.length > cabem ? cabem - 1 : naCelula.length;
      naCelula.slice(0, visiveis).forEach((ponto, i) => mapa.pontos.push({ ponto, ...lugar(i) }));
      if (visiveis < naCelula.length) mapa.sobras.push({ ...lugar(visiveis), area, coluna: coluna.nome, pontos: naCelula.slice(visiveis) });
      linhas = Math.max(linhas, Math.ceil(Math.min(naCelula.length, cabem) / porLinha[c]));
    });
    y += Math.max(respiro + linhas * PASSO_Y + (estreito ? 10 : 14), estreito ? 0 : 72);
  });
  mapa.altura = y;
  return mapa;
}

/** "1 min 20 s" */
export function tempoPorExtenso(segundos: number): string {
  const min = Math.floor(segundos / 60);
  const seg = Math.round(segundos % 60);
  return [min ? `${min} min` : "", seg || !min ? `${seg} s` : ""].filter(Boolean).join(" ");
}

export const quandoVolta = (dias: number): string =>
  dias < 0 ? `Esperando há ${-dias} ${dias === -1 ? "dia" : "dias"}` : dias === 0 ? "Volta hoje" : dias === 1 ? "Volta amanhã" : `Volta em ${dias} dias`;

export const haQuanto = (dias: number): string => (dias <= 0 ? "hoje" : dias === 1 ? "ontem" : `há ${dias} dias`);
