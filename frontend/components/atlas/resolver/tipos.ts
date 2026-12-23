export interface Question {
  id: number;
  materia: string;
  topico: string;
  subtopico?: string;
  enunciado: string;
  enunciado_limpo?: string;
  alternativas?: Record<string, string>;
  gabarito: string;
  banca?: string;
  ano?: number;
  dificuldade?: number | null;
  categoria_banca?: string | null;
  tipo?: string;
  figura_path?: string | null;
  edicao?: string;
  etapa?: string;
  tipo_material?: string;
  pais?: string;
  solucao?: string;
  estrategias_esperadas?: string | string[] | null;
  lema_id?: number | null;
  lema_codigo?: string | null;
}

export interface SubmitResult {
  id?: number | string | null;
  acertou: boolean;
  gabarito: string;
  resposta_enviada: string;
  /** Só existe quando a resposta foi guardada em uma conta. */
  sm2?: {
    repeticoes: number;
    fator_facilidade: number;
    intervalo_dias: number;
    proxima_revisao_data: string;
  };
  imagem_resolucao_path?: string | null;
  estrategias_esperadas?: string | null;
}

export interface FeedbackState {
  util: boolean | null;
  concorda: boolean | null;
  comentario: string;
  submitting: boolean;
  submitted: boolean;
  error: string | null;
}

export interface DiagnosticoIaResult {
  id?: number | string | null;
  status_resolucao: string;
  transcricao_latex?: string;
  diagnostico: string;
  /** A IA resolveu por conta própria e chegou em outra resposta. */
  conta_diverge?: boolean;
  /** O banco não tem gabarito nem resolução desta questão. */
  sem_referencia?: boolean;
  linha_do_erro?: string;
  dica_proximo_passo?: string;
  estrategia_identificada?: string;
  modelo?: string;
  confianca?: number | string;
}

export interface DiscursiveEvaluationResult {
  veredito: "aprovado" | "parcial" | "sem_desenvolvimento" | "incorreto";
  desenvolvimento_presente: boolean;
  resultado_final_correto: boolean;
  etapas_corretas: string[];
  erros_identificados: string[];
  feedback_latex: string;
  precisa_revisao_humana: boolean;
  ocr_review_required?: boolean;
  sem_referencia?: boolean;
  diagnostico?: string;
  modelo?: string;
  confianca?: number | string;
  transcricao_latex?: string;
  linha_do_erro?: string;
  dica_proximo_passo?: string;
}

export interface Dica {
  nivel: number;
  dica: string;
  modelo?: string;
  confianca?: number;
  /** A conta da IA não chegou no gabarito do banco. */
  diverge?: boolean;
  semReferencia?: boolean;
  /** Resolução que veio com a questão, sem IA. */
  doBanco?: boolean;
  /** A IA não respondeu e a original está em outra língua. */
  outraLingua?: boolean;
}

/** "fora": anulada ou sem gabarito oficial. Não soma, não desconta e não entra no total. */
export type Desfecho = "acerto" | "erro" | "em_branco" | "fora";

/** Data da próxima revisão por extenso: "amanhã" ou "24 de dezembro". */
export function quandoRevisar(sm2?: SubmitResult["sm2"]) {
  if (!sm2) return "";
  if (sm2.intervalo_dias === 1) return "amanhã";
  const data = new Date(sm2.proxima_revisao_data.length === 10 ? `${sm2.proxima_revisao_data}T12:00:00` : sm2.proxima_revisao_data);
  return Number.isNaN(data.getTime()) ? `em ${sm2.intervalo_dias} dias` : `em ${data.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`;
}

/** A IA devolve um código; o aluno lê uma frase. */
const LEITURAS: Record<string, string> = {
  correto: "O caminho está certo",
  erro_conta_sinal: "O caminho está certo, a conta escorregou",
  erro_algebraico: "Uma passagem algébrica não vale",
  erro_conceitual: "O conceito usado não serve aqui",
  erro_interpretacao: "O enunciado pede outra coisa",
  incompleto: "Falta terminar o caminho",
};

export const tituloDaLeitura = (status?: string, conferirLetra?: boolean) =>
  conferirLetra ? "Confira o que foi lido da sua letra" : (LEITURAS[status ?? ""] ?? "Leitura da sua resolução");
