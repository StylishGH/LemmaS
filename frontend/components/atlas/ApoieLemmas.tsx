import { APOIO_URL, linkDeApoio } from "@/lib/apoio";

/** Link discreto do rodapé para a página de doação. */
export function ApoieLemmas() {
  const href = linkDeApoio(APOIO_URL);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      Apoie o LemmaS<span className="sr-only"> (abre em outra aba)</span>
    </a>
  );
}
