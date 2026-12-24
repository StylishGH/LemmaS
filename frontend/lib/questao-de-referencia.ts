import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_STORAGE_URL } from "./image-url";

export interface Figura {
  mimeType: string;
  base64Data: string;
}
export interface Referencia {
  gabarito: string;
  solucao: string;
  temFigura: boolean;
  /** Vazia quando a figura não carregou a tempo: aí a IA precisa saber que não viu. */
  figura?: Figura;
}

const TETO_DA_FIGURA = 3_000_000;
const TETO_DA_SOLUCAO = 6000;

/** Só o nosso armazenamento: o servidor nunca busca um endereço que veio de fora. */
export function enderecoDaFigura(figuraPath: unknown, enunciado: unknown): string | null {
  const noTexto = typeof enunciado === "string" ? enunciado.match(/!\[[^\]]*\]\(([^)\s]+)\)/)?.[1] : undefined;
  const caminho = (typeof figuraPath === "string" && figuraPath.trim()) || noTexto;
  if (!caminho) return null;
  if (caminho.startsWith(`${SUPABASE_STORAGE_URL}/`)) return caminho.includes("..") ? null : caminho;
  if (!/^\/?data\/imagens\/[\w./ -]+$/.test(caminho) || caminho.includes("..")) return null;
  return `${SUPABASE_STORAGE_URL}/${caminho.replace(/^\/?data\/imagens\//, "")}`;
}

async function baixar(endereco: string): Promise<Figura | undefined> {
  try {
    const res = await fetch(endereco, { signal: AbortSignal.timeout(2500), redirect: "error" });
    const mimeType = res.headers.get("content-type")?.split(";")[0] ?? "";
    if (!res.ok || !/^image\/(?:png|jpe?g|webp)$/.test(mimeType)) return undefined;
    const bytes = Buffer.from(await res.arrayBuffer());
    return bytes.length > TETO_DA_FIGURA ? undefined : { mimeType, base64Data: bytes.toString("base64") };
  } catch {
    return undefined;
  }
}

/** O que o banco sabe da questão e a IA precisa para não corrigir no escuro. */
export async function questaoDeReferencia(supabase: SupabaseClient, id: unknown): Promise<Referencia | null> {
  const numero = Number(id);
  if (!Number.isInteger(numero) || numero <= 0) return null;
  const { data } = await supabase.from("questoes").select("gabarito, solucao, figura_path, enunciado").eq("id", numero).maybeSingle();
  if (!data) return null;
  const temFigura = Boolean(data.figura_path?.trim()) || /!\[[^\]]*\]\(/.test(data.enunciado ?? "");
  const endereco = enderecoDaFigura(data.figura_path, data.enunciado);
  return {
    gabarito: (data.gabarito ?? "").trim(),
    solucao: (data.solucao ?? "").trim().slice(0, TETO_DA_SOLUCAO),
    temFigura,
    figura: endereco ? await baixar(endereco) : undefined,
  };
}

/**
 * O plano B lê uma imagem só. Sem rascunho do aluno, ele recebe a figura da questão;
 * com rascunho, o rascunho tem preferência e o texto passa a dizer que a figura não foi.
 */
export function paraUmaImagem(prompt: string, r: Referencia | null, rascunho?: Figura): { prompt: string; inlineImage?: Figura } {
  if (!rascunho || !r?.figura) return { prompt, inlineImage: rascunho ?? r?.figura };
  return { prompt: prompt.replace(sobreAFigura(r), () => sobreAFigura({ ...r, figura: undefined })), inlineImage: rascunho };
}

/** Bloco do prompt sobre a figura. Sem ela, a IA diz o que falta em vez de inventar medida. */
export const sobreAFigura = (r: Referencia | null): string =>
  !r?.temFigura
    ? ""
    : r.figura
      ? "\nFIGURA: a figura da questão está anexada. Use só o que dá para ler nela. Se faltar uma medida que o enunciado diz estar na figura, diga qual falta e não invente valor.\n"
      : "\nFIGURA: a questão tem uma figura que você NÃO está vendo. Não descreva nem suponha a figura. Se a conta depender de um dado que só ela mostra, diga isso com clareza e explique o método sem inventar valor.\n";
