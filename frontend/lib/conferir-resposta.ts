import { medir } from "./consentimento";
import { mesmaLetra } from "./gabarito";

export interface RespostaConferida {
  letra: string;
  acertou: boolean;
  gabarito: string;
  /** Quando a questão volta na revisão. Só existe com conta. */
  sm2?: { repeticoes: number; fator_facilidade: number; intervalo_dias: number; proxima_revisao_data: string };
}

export class SessaoTerminou extends Error {}

/**
 * Confere uma questão de marcar. Com conta, a resposta fica guardada e entra na revisão.
 * Sem conta, a comparação acontece aqui mesmo: o gabarito já vem com a questão, e nada é gravado.
 */
export async function conferirResposta(q: { id: number; gabarito: string }, letra: string, opcoes: { temConta: boolean; segundos: number }): Promise<RespostaConferida> {
  if (!opcoes.temConta) {
    medir("resposta_enviada", { tipo: "objetiva", conta: "nao" });
    return { letra, acertou: mesmaLetra(letra, q.gabarito), gabarito: q.gabarito.trim() };
  }
  const res = await fetch(`/api/questions/${q.id}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resposta: letra, tempo_segundos: opcoes.segundos, origem: "banco" }),
  }).catch(() => null);
  if (res?.status === 401) throw new SessaoTerminou();
  const dados = await res?.json().catch(() => null);
  if (res?.status === 409 && dados?.error) throw new Error(dados.error);
  if (!res?.ok || !dados || dados.error) throw new Error("Não deu para conferir agora. Sua escolha continua marcada: confira a internet e tente de novo.");
  medir("resposta_enviada", { tipo: "objetiva", conta: "sim" });
  return { letra, acertou: dados.acertou, gabarito: String(dados.gabarito ?? q.gabarito).trim(), sm2: dados.sm2 };
}
