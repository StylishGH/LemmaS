import Link from "next/link";

/** O L de lema, que também é o par de eixos, com o ponto que a pessoa procura. */
export function Simbolo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="currentColor" d="M0 0h12v36h36v12H0z" />
      <circle className="at-ponto" cx="37" cy="11" r="11" />
    </svg>
  );
}

export function Marca({ href = "/", rotulo = "LemmaS, painel" }: { href?: string; rotulo?: string }) {
  return (
    <Link className="at-marca" href={href} aria-label={rotulo}>
      <Simbolo />
      LemmaS
    </Link>
  );
}
