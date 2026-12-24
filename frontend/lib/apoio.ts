/**
 * Página de doação, fora do LemmaS (Ko-fi, Apoia.se...). Vazio: o link não aparece.
 * A doação é voluntária e não libera nada: com algo em troca, vira uso comercial na hospedagem.
 */
export const APOIO_URL: string = "";

/** Só aceita endereço https completo. */
export const linkDeApoio = (url: string) => (/^https:\/\/[^\s/]+\.[^\s/]+/.test(url) ? url : null);
