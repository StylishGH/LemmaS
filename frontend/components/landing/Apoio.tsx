import { APOIO_URL, linkDeApoio } from "@/lib/apoio";
import s from "./landing.module.css";

/** Convite para doar, no fim da landing. Sem página de doação, a seção não aparece. */
export function Apoio() {
  const href = linkDeApoio(APOIO_URL);
  if (!href) return null;
  return (
    <section className={s.apoio} id="apoie">
      <h2>Ajude o LemmaS a continuar grátis.</h2>
      <div>
        <p>
          O LemmaS é feito por um estudante e não tem anúncio. Se ele te ajuda e você pode, uma doação de qualquer valor ajuda a pagar os custos do site e da IA.
        </p>
        <p>É voluntária e não libera nada: quem não doa usa o mesmo site, inteiro.</p>
        <a className="at-contorno" href={href} target="_blank" rel="noopener noreferrer">
          Apoiar no Apoia.se<span className="sr-only"> (abre em outra aba)</span>
        </a>
      </div>
    </section>
  );
}
