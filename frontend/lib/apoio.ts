/**
 * Página de doação, fora do LemmaS. Vazio: o link não aparece.
 * A doação é voluntária e não libera nada no site.
 */
export const APOIO_URL: string = "https://apoia.se/lemmas";

/** Só aceita endereço https completo. */
export const linkDeApoio = (url: string) => (/^https:\/\/[^\s/]+\.[^\s/]+/.test(url) ? url : null);
