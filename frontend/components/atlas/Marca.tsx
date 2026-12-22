import Link from "next/link";

export function Marca({ href = "/", rotulo = "LemmaS, painel" }: { href?: string; rotulo?: string }) {
  return (
    <Link className="at-marca" href={href} aria-label={rotulo}>
      Lem<i aria-hidden="true" />maS
    </Link>
  );
}
