/** A banca anulou a questão: não existe resposta certa, então ninguém acerta nem erra. */
export const foiAnulada = (gabarito?: string | null) => /^anulad/i.test(gabarito?.trim() ?? "");

/** "Discursiva" e "Sem Gabarito Oficial" são etiquetas do banco, não respostas. */
export function gabaritoParaMostrar(gabarito?: string | null): string | undefined {
  const texto = gabarito?.trim();
  if (!texto || /^(?:discursiva|sem gabarito)/i.test(texto)) return undefined;
  return foiAnulada(texto) ? "anulada pela banca, sem resposta certa" : texto;
}

export const AVISO_ANULADA = "A banca anulou esta questão: ela não tem resposta certa. Vale para treinar a conta, mas não entra no seu resultado.";
