export interface TrocaCaminhos { pergunta: string; resposta: string }
export interface Caminhos {
  porQueFunciona: string;
  atalho: string;
  diverge: boolean;
  semGabarito: boolean;
  fontes: { confirmado: { codigo: string; titulo: string | null } | null; lemas: { codigo: string; titulo: string | null }[]; questoes: { id: number }[] };
}

export async function pedirCaminhos(questaoId: number, pergunta?: string, historico: TrocaCaminhos[] = [], caminho?: string): Promise<Caminhos | { resposta: string }> {
  const resposta = await fetch("/api/ai/caminhos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questaoId, pergunta, historico, caminho }) });
  if (!resposta.ok) throw new Error("Não foi possível receber a resposta. Tente de novo.");
  return resposta.json();
}
