import { MATERIAS_COM_FIGURA, nomeDeArquivo, type Exemplos, type Figura } from "@/lib/exemplos";

/** O exemplo e a figura de um lema, lidos dos mesmos arquivos de public, para já saírem prontos na página dele. */
export async function exemploDoLema(codigo: string, materia: string) {
  const nome = nomeDeArquivo(materia);
  const [exemplos, figuras] = await Promise.all([
    import(`@/public/exemplos/${nome}.json`).then((m) => m.default as Exemplos),
    MATERIAS_COM_FIGURA.includes(materia) ? import(`@/public/figuras/${nome}.json`).then((m) => m.default as unknown as Record<string, Figura>) : null,
  ]);
  const exemplo = exemplos[codigo];
  return exemplo ? { exemplo, figura: figuras?.[codigo] } : null;
}

/** Texto cortado no banco: a página abre, mas não vai para o Google até ser corrigida. */
const INCOMPLETOS = ["LEMA-2569"];

/** Lema sem exemplo é o que tem erro conhecido no catálogo. */
export const vaiParaBusca = async (codigo: string, materia: string) => !INCOMPLETOS.includes(codigo) && (await exemploDoLema(codigo, materia)) !== null;
