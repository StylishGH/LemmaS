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

/** Questão escrita pela pessoa, sem gabarito do banco. */
export interface CaminhosLivres extends Caminhos {
  resposta: string;
  usarIdeia: string;
  usarAtalho: string;
  /** Se a resposta que a pessoa trouxe bate com a da IA. "duvida": a conta feita no código não confirmou que está errada. */
  confere: boolean | "duvida" | null;
  desvio: string;
}
export type Alvo = { questaoId: number } | { enunciado: string };

export class SemConta extends Error {}

export interface Passo {
  titulo: string;
  texto: string;
}

/** Cada ### abre um passo. Texto sem título vira um passo só, e a tela mostra como texto corrido. */
export function separarPassos(texto: string): Passo[] {
  return texto
    .replace(/\r/g, "")
    .replace(/^[ \t]*[-*][ \t]+/gm, "• ")
    .split(/^#{1,4}[ \t]+/m)
    .map((parte, i) => {
      if (i === 0) return { titulo: "", texto: parte.trim() };
      const fim = parte.indexOf("\n");
      const [titulo, resto] = fim < 0 ? [parte, ""] : [parte.slice(0, fim), parte.slice(fim)];
      return { titulo: titulo.replace(/^\d+[.)]\s*/, "").replace(/\*\*/g, "").replace(/[:.]\s*$/, "").trim(), texto: resto.trim() };
    })
    .filter((p) => p.titulo || p.texto);
}

async function pedir<T>(corpo: object): Promise<T> {
  const res = await fetch("/api/ai/caminhos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }).catch(() => null);
  const dados = await res?.json().catch(() => null);
  if (res?.status === 401) throw new SemConta(dados?.error);
  if (!res?.ok || !dados) throw new Error(dados?.error || "Não chegou. Confira a internet e tente de novo.");
  return dados;
}

export const pedirCaminhos = (questaoId: number) => pedir<Caminhos>({ questaoId });

export const compararEnunciado = (enunciado: string, minhaResposta: string) => pedir<CaminhosLivres>({ enunciado, ...(minhaResposta && { minhaResposta }) });

export const perguntarSobre = (alvo: Alvo, pergunta: string, historico: TrocaCaminhos[], caminho: string) =>
  pedir<{ resposta: string }>({ ...alvo, pergunta, historico, caminho: caminho.slice(0, 4000) }).then((r) => r.resposta);
