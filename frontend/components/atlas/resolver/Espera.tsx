import Link from "next/link";
import s from "./resolver.module.css";

const Seta = () => (
  <svg viewBox="0 0 28 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12h21M16 4l8 8-8 8" />
  </svg>
);

/** Antes de começar: treinar, fazer um simulado rápido ou montar o seu. */
export function Espera({ foco, aviso, aoTreinar, aoSimular }: { foco: React.ReactNode; aviso?: string; aoTreinar: () => void; aoSimular: () => void }) {
  return (
    <div className={`at-pagina ${s.espera}`}>
      <div>
        {aviso && (
          <p role="alert" className="at-aviso mb-8" data-erro>
            {aviso}
          </p>
        )}
        <h1 className="at-titulo">Como você quer resolver hoje?</h1>
        {foco}
      </div>
      <ul className={s.jeitos}>
        <li>
          <button type="button" onClick={aoTreinar}>
            <b>Treinar sem pressa</b>
            <span>Você escolhe as questões, resolve na lousa e pede uma direção quando travar.</span>
            <Seta />
          </button>
        </li>
        <li>
          <button type="button" onClick={aoSimular}>
            <b>Simulado de 15 questões</b>
            <span>45 minutos no relógio, sem dicas e com o gabarito só no final.</span>
            <Seta />
          </button>
        </li>
        <li>
          <Link href="/questoes">
            <b>Montar o meu simulado</b>
            <span>Escolha prova, assunto e dificuldade no banco e decida quanto tempo vai ter.</span>
            <Seta />
          </Link>
        </li>
      </ul>
    </div>
  );
}
