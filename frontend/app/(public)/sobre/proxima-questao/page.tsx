import type { Metadata } from "next";
import { Documento } from "@/components/atlas/Documento";
import { PROJETO_DADOS } from "@/components/landing/Projeto";
import s from "./teste.module.css";

export const metadata: Metadata = {
  title: "Qual questão vem depois?",
  description: "O teste que compara dois jeitos de sugerir a próxima questão: pelo texto parecido ou pelo lema em comum.",
};

const NOTEBOOK = "https://github.com/StylishGH/LemmaS/blob/main/data/notebooks/classifica%C3%A7%C3%A3o_lemas_quest%C3%B5es.ipynb";

/* As três notas que cada avaliador deu, na ordem das sugestões. Fonte: piloto de 24/11/2026, consulta 23115. */
const NOTAS: [string, number[], number[]][] = [
  ["Pessoa 1", [1, 1, 1], [3, 1, 1]],
  ["Pessoa 2", [1, 2, 1], [3, 2, 2]],
  ["Astra 6.2", [1, 1, 1], [2, 2, 2]],
  ["Codex", [0, 2, 0], [3, 2, 2]],
  ["Gemini 4 Carbon", [0, 1, 0], [2, 2, 1]],
];
const media = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
const escrever = (n: number, casas: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/* nDCG@3 médio dos cinco avaliadores, protocolo original. */
const METODOS: [string, number][] = [
  ["Só o texto", 0.828],
  ["Texto, lemas e forma da fórmula", 0.856],
  ["Texto e lemas", 0.924],
];

export default function ProximaQuestaoPage() {
  return (
    <Documento
      titulo="Qual questão vem depois?"
      resumo="Quem erra precisa treinar o mesmo raciocínio, e nem sempre ele está na questão com as palavras mais parecidas. Este teste compara dois jeitos de sugerir a próxima."
    >
      <section>
        <h2>Um caso do teste</h2>
        <p>A questão de partida pede para mostrar que todos os planos tangentes ao gráfico de uma função passam pela origem.</p>
        <div className={s.sugestoes}>
          <div>
            <h3>O texto sugeriu</h3>
            <ul>
              <li>Continuidade de duas funções na origem</li>
              <li>Gradiente e derivada direcional</li>
              <li>Continuidade de três funções, ponto a ponto</li>
            </ul>
          </div>
          <div>
            <h3>Os lemas sugeriram</h3>
            <ul>
              <li>Plano tangente a partir do gradiente</li>
              <li>Regra da cadeia em duas variáveis</li>
              <li>Diferencial e variação aproximada</li>
            </ul>
          </div>
        </div>
        <figure className={s.notas}>
          <figcaption>
            <b>Nota média das três sugestões, de 0 a 3</b>
            <span className={s.legenda}>
              <span>Só o texto</span>
              <span data-lema>Com os lemas</span>
            </span>
          </figcaption>
          <dl>
            {NOTAS.map(([nome, texto, lema]) => (
              <div key={nome}>
                <dt>{nome}</dt>
                {[texto, lema].map((n, i) => (
                  <dd key={i} data-lema={i === 1 || undefined}>
                    <span className="sr-only">{i ? "Com os lemas: " : "Só o texto: "}</span>
                    <i style={{ width: `${(media(n) / 3) * 100}%` }} />
                    <span>{escrever(media(n), 1)}</span>
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </figure>
      </section>
      <section>
        <h2>Como foi medido</h2>
        <ul>
          <li>62 questões e um banco de 3.000 lemas. A IA propôs os lemas de cada questão, e a revisão humana corrigiu 7 das 62.</li>
          <li>8 questões de partida e 65 pares para julgar, em ordem embaralhada e sem mostrar qual método sugeriu cada um.</li>
          <li>Notas de 0 a 3 de duas pessoas e três modelos de IA. A nota diz quanto praticar a sugestão ajuda a resolver a questão de partida.</li>
          <li>As duas pessoas concordaram em 78% dos pares sobre a sugestão servir ou não.</li>
        </ul>
      </section>
      <section>
        <h2>O que deu certo</h2>
        <p>São só 8 questões de partida, as mesmas em que a regra foi escolhida, e o ganho veio de uma delas. Leia como pista, não como prova.</p>
        <table className={s.metodos}>
          <caption>Qualidade da ordem das três sugestões (nDCG@3)</caption>
          <tbody>
            {METODOS.map(([nome, valor]) => (
              <tr key={nome}>
                <th scope="row">{nome}</th>
                <td>{escrever(valor, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          O valor 1 seria a ordem perfeita. A regra que ficou soma 65% de lemas em comum e 35% de texto parecido. Comparar a forma das fórmulas em LaTeX atrapalhava
          a ordem, então saiu da conta.
        </p>
      </section>
      <section>
        <h2>O que ainda não dá para afirmar</h2>
        <ul>
          <li>A regra foi escolhida e testada nas mesmas 8 questões de partida. Vale como exploração, não como prova.</li>
          <li>O ganho sobre o texto veio de uma única questão de partida, a do exemplo. Nas outras 7, os dois jeitos sugeriram as mesmas três questões.</li>
          <li>Em 30 das 62 questões, nenhuma outra tinha lema em comum. Nesses casos, só o texto decide.</li>
          <li>Dois enunciados do teste tinham defeito. Refazendo a conta sem eles, texto e lemas continuam na frente.</li>
          <li>As notas são da versão com os lemas que a IA propôs. Falta medir com os 7 corrigidos.</li>
        </ul>
        <p>É um teste pequeno. Por isso a sugestão por lema ainda não está no ar.</p>
      </section>
      <section>
        <h2>O próximo passo</h2>
        <p>Repetir com 30 questões de partida novas e a regra fixada antes, contra duas alternativas simples: só o texto e uma questão sorteada do mesmo tópico.</p>
        <p>
          <a href={PROJETO_DADOS} target="_blank" rel="noreferrer">
            Ver o plano completo no GitHub
          </a>
        </p>
        <p>
          <a href={NOTEBOOK} target="_blank" rel="noreferrer">
            Abrir o notebook do teste
          </a>
        </p>
      </section>
    </Documento>
  );
}
