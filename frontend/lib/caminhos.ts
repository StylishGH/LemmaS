export interface TrocaCaminhos {
  pergunta: string;
  resposta: string;
}
export interface LemaCitado {
  codigo: string;
  titulo: string | null;
}
export interface Caminhos {
  porQueFunciona: string;
  atalho: string;
  diverge: boolean;
  semGabarito: boolean;
  /** Vínculo conferido entre a questão e o lema. */
  lemaDaQuestao: LemaCitado | null;
  /** Lemas do banco que a IA disse ter usado. É leitura da IA, não vínculo conferido. */
  lemasUsados: LemaCitado[];
}

async function pedir<T>(corpo: object): Promise<T> {
  const res = await fetch("/api/ai/caminhos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }).catch(() => null);
  const dados = await res?.json().catch(() => null);
  if (!res?.ok || !dados) throw new Error(dados?.error || "Não chegou. Confira a internet e tente de novo.");
  return dados;
}

export const pedirCaminhos = (questaoId: number) => pedir<Caminhos>({ questaoId });

export const perguntarSobre = (questaoId: number, pergunta: string, historico: TrocaCaminhos[], caminho: string) =>
  pedir<{ resposta: string }>({ questaoId, pergunta, historico, caminho: caminho.slice(0, 4000) }).then((r) => r.resposta);
