import type { Metadata } from "next";
import Link from "next/link";
import { Documento } from "@/components/atlas/Documento";
import { PROJETO_DADOS } from "@/components/landing/Projeto";

export const metadata: Metadata = {
  title: "Como o LemmaS é feito",
  description: "Os dados, os modelos e o código por trás do LemmaS, com o que já funciona e o que ainda é experimento.",
};

const REPO = "https://github.com/StylishGH/LemmaS";
const Fora = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

export default function SobrePage() {
  return (
    <Documento
      titulo="Como o LemmaS é feito"
      resumo="Dois alunos marcam a mesma letra errada por motivos diferentes. O LemmaS existe para achar o motivo, e esta página mostra como."
    >
      <section>
        <h2>Três coisas que nunca se misturam</h2>
        <dl>
          <div>
            <dt>O que o aluno fez</dt>
            <dd>A resposta, o tempo e o rascunho ficam guardados como chegaram. Nada depois disso altera o original.</dd>
          </div>
          <div>
            <dt>O que a IA achou</dt>
            <dd>Diagnóstico, dica e leitura de foto são hipóteses. Cada uma fica registrada com o modelo que a gerou.</dd>
          </div>
          <div>
            <dt>O que foi confirmado</dt>
            <dd>Gabarito confiável, regra de conta ou uma pessoa. Sem gabarito, o LemmaS não diz que você errou.</dd>
          </div>
        </dl>
      </section>
      <section>
        <h2>Dados</h2>
        <p>
          As questões de olimpíada, vestibular e concurso militar são limpas em Python, classificadas por matéria, tópico e prova, e guardadas em Postgres com
          acesso por linha: cada aluno só lê o que é dele.
        </p>
        <p>
          <Fora href={`${REPO}/blob/main/docs/data-pipeline.md`}>Ver o caminho dos dados</Fora>
        </p>
      </section>
      <section>
        <h2>O lema certo para cada questão</h2>
        <p>
          Quase toda questão do banco tinha um lema ligado a ela, mas 75% dessas ligações apontavam para textos de enchimento. Esses lemas saíram do site, e a
          classificação está sendo refeita do zero.
        </p>
        <p>
          A pergunta central é se ler a resolução identifica o lema melhor do que ler só o enunciado. O plano tem nove objetivos, cada um com teste e meta definidos
          antes, e o resultado sai mesmo quando der errado.
        </p>
        <p>
          <Fora href={PROJETO_DADOS}>Acompanhar o projeto no GitHub</Fora>
        </p>
      </section>
      <section>
        <h2>Aprendizado de máquina</h2>
        <p>
          Um piloto testou como sugerir a próxima questão. Ele compara o texto, que vira vetor com BGE-M3, e os lemas que as duas questões usam. Comparar também a
          forma das fórmulas piorou as sugestões, e por isso saiu.
        </p>
        <p>
          Guilherme revisou os lemas de 62 questões e corrigiu 7. No teste, duas pessoas e três IAs deram nota a 65 pares sem saber qual método sugeriu cada um.
        </p>
        <p>
          <Link href="/sobre/proxima-questao">Ver o teste e o que ele ainda não prova</Link>
        </p>
        <p>
          <Fora href={`${REPO}/blob/main/data/notebooks/classifica%C3%A7%C3%A3o_lemas_quest%C3%B5es.ipynb`}>Abrir o notebook</Fora>
        </p>
      </section>
      <section>
        <h2>A IA que guia</h2>
        <p>
          A MathAI Engine escolhe o modelo pelo trabalho. O Nemotron cuida da demonstração formal, o DeepSeek procura o caminho intuitivo e o Gemini lê a foto do
          caderno. As respostas voltam em formato fixo, e as contas passam pelo SymPy.
        </p>
        <p>
          <Fora href={`${REPO}/blob/main/backend/app/services/mathai/gateway.py`}>Ver o código que escolhe o modelo</Fora>
        </p>
      </section>
      <section>
        <h2>O que já funciona e o que é experimento</h2>
        <dl>
          <div>
            <dt>No ar</dt>
            <dd>Banco de questões, lousa, leitura de foto, dicas, segunda opinião, simulados e revisão espaçada por SM-2.</dd>
          </div>
          <div>
            <dt>Em teste</dt>
            <dd>Sugestão da próxima questão por lema em comum, com um piloto de 8 questões avaliado. E um agendador de revisões inspirado no FSRS, sem calibração com alunos reais.</dd>
          </div>
          <div>
            <dt>Pesquisa</dt>
            <dd>Dificuldade das questões por Teoria de Resposta ao Item e previsão do que o aluno já domina.</dd>
          </div>
        </dl>
      </section>
      <section>
        <h2>Quem faz</h2>
        <p>
          Guilherme Henrique, estudante de Licenciatura em Matemática na UFF e de Ciência de Dados. O LemmaS junta as duas coisas: rigor de matemática e modelo em
          produção.
        </p>
        <ul>
          <li>
            <Fora href={REPO}>Código no GitHub</Fora>
          </li>
          <li>
            <Fora href="https://www.linkedin.com/in/ghmendes02/">LinkedIn</Fora>
          </li>
          <li>
            <Fora href="https://www.instagram.com/ghmendes.id/">Instagram</Fora>
          </li>
          <li>
            <a href="mailto:ghmendes@id.uff.br">ghmendes@id.uff.br</a>
          </li>
        </ul>
      </section>
    </Documento>
  );
}
