import Link from "next/link";
import { REPO } from "@/lib/repositorios";
import s from "./landing.module.css";

const LINKS = [
  ["LinkedIn", "https://www.linkedin.com/in/ghmendes02/"],
  ["GitHub", REPO],
  ["Instagram", "https://www.instagram.com/ghmendes.id/"],
];

export function QuemFaz() {
  return (
    <section className={s.quemFaz} id="quem-faz">
      <h2>Quem faz</h2>
      <div>
        <p className={s.apresentacao}>
          Eu sou Guilherme Henrique. Estudo Licenciatura em Matemática na UFF e Ciência de Dados, e o LemmaS é onde as duas se encontram.
        </p>
        <p>
          Comecei porque duas pessoas erram a mesma questão por motivos diferentes, e a nota não mostra isso. Cuido dos dados, da IA e do site. Achou um erro ou
          quer conversar sobre o projeto? Me escreve.
        </p>
        <p className="mt-4">
          <Link href="/portfolio">Ver o projeto por dentro</Link>
        </p>
        <ul>
          <li>
            <a href="mailto:ghmendes@id.uff.br">ghmendes@id.uff.br</a>
          </li>
          {LINKS.map(([nome, href]) => (
            <li key={nome}>
              <a href={href} target="_blank" rel="noreferrer">
                {nome}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
