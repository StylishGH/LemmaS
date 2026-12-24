import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { ExemploLema } from "@/components/atlas/ExemploLema";
import { ProsaLema } from "@/components/atlas/ProsaLema";
import s from "@/components/atlas/lemas.module.css";
import { Formula } from "@/components/landing/Lema";
import { enderecoBanco } from "@/components/landing/dados";
import { lemasDoAcervo } from "@/lib/acervo";
import { exemploDoLema, vaiParaBusca } from "@/lib/exemplo-no-servidor";
import { codigoDoEndereco, enderecoLema, textoSimples, vizinhos } from "@/lib/lemas";

/* Cada página é montada na primeira visita e guardada por um dia. São mais de mil: montar todas a cada publicação seria desperdício. */
export const revalidate = 86400;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ lema: string }> };

const achar = cache(async (trecho: string) => {
  const codigo = codigoDoEndereco(trecho);
  const lemas = codigo ? await lemasDoAcervo() : [];
  const lema = lemas.find((l) => l.codigo === codigo);
  if (!lema) notFound();
  return { lema, lemas };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lema } = await achar((await params).lema);
  const titulo = textoSimples(lema.titulo);
  const naBusca = await vaiParaBusca(lema.codigo, lema.materia);
  return {
    title: naBusca ? `${titulo}: fórmula e exemplo` : titulo,
    description: [lema.quando && textoSimples(lema.quando), `${titulo}: a fórmula${naBusca ? " e um exemplo resolvido" : ""}, em ${lema.materia}.`].filter(Boolean).join(" "),
    alternates: { canonical: enderecoLema(lema) },
    robots: naBusca ? undefined : { index: false },
  };
}

export default async function PaginaDoLema({ params }: Props) {
  const trecho = (await params).lema;
  const { lema, lemas } = await achar(trecho);
  const endereco = enderecoLema(lema);
  if (endereco !== `/lemas/${trecho}`) permanentRedirect(endereco);
  const pronto = await exemploDoLema(lema.codigo, lema.materia);

  return (
    <div className={s.pagina}>
      <nav aria-label="Caminho">
        <Link href="/lemas">Lemas</Link>
        <Link href={`/lemas?materia=${encodeURIComponent(lema.materia)}`}>{lema.materia}</Link>
      </nav>
      <article className={s.lema}>
        <h1>
          <ProsaLema texto={lema.titulo} />
        </h1>
        <Formula texto={lema.formula} />
        {lema.quando && (
          <>
            <h2>Quando usar</h2>
            <p>
              <ProsaLema texto={lema.quando} />
            </p>
          </>
        )}
        {lema.porque && (
          <>
            <h2>Por que vale</h2>
            <p>
              <ProsaLema texto={lema.porque} />
            </p>
          </>
        )}
        {pronto && <ExemploLema codigo={lema.codigo} materia={lema.materia} pronto={pronto} />}
        <Link className="at-botao" href={enderecoBanco(undefined, lema.materia)}>
          Fazer questões de {lema.materia}
        </Link>
      </article>
      <aside aria-labelledby="veja-tambem">
        <h2 id="veja-tambem">Veja também</h2>
        <ul>
          {vizinhos(lemas, lema).map((l) => (
            <li key={l.codigo}>
              <Link href={enderecoLema(l)}>
                <ProsaLema texto={l.titulo} />
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
