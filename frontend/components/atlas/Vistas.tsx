import Link from "next/link";

interface Vista {
  id: string;
  nome: string;
  href: string;
}

/** Troca entre as partes de uma mesma área: Hoje/Mapa/Desempenho, Questões/Lemas. */
export function Vistas({ rotulo, atual, itens }: { rotulo: string; atual: string; itens: Vista[] }) {
  return (
    <nav className="at-seg at-vistas" aria-label={rotulo}>
      {itens.map((v) => (
        <Link key={v.id} href={v.href} scroll={false} aria-current={v.id === atual ? "page" : undefined}>
          {v.nome}
        </Link>
      ))}
    </nav>
  );
}
