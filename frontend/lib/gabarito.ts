/** A banca anulou a questão: não existe resposta certa, então ninguém acerta nem erra. */
export const foiAnulada = (gabarito?: string | null) => /^anulad/i.test(gabarito?.trim() ?? "");

/** "Discursiva" e "Sem Gabarito Oficial" são etiquetas do banco, não respostas. */
export function gabaritoParaMostrar(gabarito?: string | null): string | undefined {
  const texto = gabarito?.trim();
  if (!texto || /^(?:discursiva|sem gabarito)/i.test(texto)) return undefined;
  return foiAnulada(texto) ? "anulada pela banca, sem resposta certa" : texto;
}

/** Sem letra oficial não dá para dizer que alguém errou. A discursiva é outra história: quem corrige é a leitura da resolução. */
export const temComoCorrigir = (gabarito?: string | null, discursiva = false) => !foiAnulada(gabarito) && (discursiva || gabaritoParaMostrar(gabarito) !== undefined);

/** A letra marcada é a do gabarito? A mesma conta que o servidor faz. */
export const mesmaLetra = (letra: string, gabarito?: string | null) => letra.trim().toUpperCase() === (gabarito ?? "").trim().toUpperCase();

export const AVISO_SEM_GABARITO = "Ainda não temos o gabarito oficial desta questão, então ela não conta como certa nem como errada. Dá para treinar a conta e pedir a resolução.";
export const AVISO_ANULADA = "A banca anulou esta questão: ela não tem resposta certa. Vale para treinar a conta, mas não entra no seu resultado.";
