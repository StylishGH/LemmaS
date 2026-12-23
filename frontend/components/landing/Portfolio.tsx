"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LinksLegais } from "@/components/atlas/AvisoCookies";
import { BotaoNoite } from "@/components/atlas/BotaoNoite";
import { Marca } from "@/components/atlas/Marca";
import { PROJETO_DADOS, REPO } from "@/lib/repositorios";
import { ASSUNTOS, enderecoBanco, numero, porMateria, type DadosVitrine } from "./dados";
import s from "./landing.module.css";
import p from "./portfolio.module.css";

/** O caminho de uma questão, na ordem em que acontece. */
const ETAPAS = [
  ["Extrair", "PyMuPDF tira texto e figuras das provas em PDF. Olimpíada vem de bases prontas, como a MathNet."],
  ["Limpar", "Pandas e regex separam cada questão. A IA só entra para consertar fórmula quebrada."],
  ["Classificar", "Cada questão recebe prova, matéria, tópico e dificuldade, e vai para o Postgres."],
  ["Aproximar", "Texto e lemas em comum apontam a próxima questão. Está em teste."],
  ["Acompanhar", "Cada resposta vira dado, e o SM‑2 calcula o dia em que a questão volta."],
];

/* nDCG@3 médio dos cinco avaliadores no piloto. Os detalhes estão em /sobre/proxima-questao. */
const METODOS: [string, number][] = [
  ["Só o texto", 0.828],
  ["Texto, lemas e forma da fórmula", 0.856],
  ["Texto e lemas", 0.924],
];

const arquivo = (caminho: string) => `${REPO}/blob/main/${caminho}`;
const PECAS: [string, string, string, string][] = [
  ["Dados", "Python, Pandas, PyMuPDF", "Das provas em PDF ao banco classificado.", arquivo("docs/data-pipeline.md")],
  ["Banco", "Postgres, Supabase", "Acesso por linha: cada aluno só lê o que é dele.", arquivo("data/schemas/04_production_rls_hardening.sql")],
  ["Modelos", "BGE-M3, nDCG", "Vetores de texto e avaliação das sugestões.", arquivo("data/notebooks/classifica%C3%A7%C3%A3o_lemas_quest%C3%B5es.ipynb")],
  ["IA", "FastAPI, Gemini, Nemotron, DeepSeek", "Escolhe o modelo pelo trabalho e troca quando um cai.", arquivo("backend/app/services/mathai/gateway.py")],
  ["Conferência", "SymPy", "Refaz a conta por regra, sem depender da IA.", arquivo("backend/app/services/mathai/arithmetic.py")],
  ["Site", "Next.js, TypeScript, KaTeX", "Lousa, simulados e a revisão espaçada.", arquivo("frontend/lib/sm2.ts")],
];

const Fora = ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
  <a href={href} className={className} target="_blank" rel="noreferrer">
    {children}
  </a>
);

export function Portfolio() {
  const [dados, setDados] = useState<DadosVitrine | null>(null);
  useEffect(() => {
    fetch("/api/vitrine")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setDados)
      .catch((e) => console.warn("Portfólio sem dados do acervo:", e));
  }, []);
  const linhas = useMemo(() => {
    const soma = porMateria(dados?.provas);
    return ASSUNTOS.map((m) => [m, soma[m] || 0] as const)
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [dados]);
  const maior = linhas[0]?.[1] || 1;

  return (
    <div className={s.pagina} data-landing>
      <header className={s.topo}>
        <Marca href="/portfolio" rotulo="LemmaS por dentro, início" />
        <nav aria-label="Nesta página">
          <a href="#resultado">Resultado</a>
          <a href="#dados">Dados</a>
          <a href="#codigo">Código</a>
          <a href="#contato">Contato</a>
        </nav>
        <Link href="/landing" className={s.entrar}>
          Quero estudar
        </Link>
        <BotaoNoite />
      </header>

      <main>
        <section className={p.abertura}>
          <h1>Da prova em PDF à próxima questão.</h1>
          <div>
            <p>
              Sou Guilherme Henrique e construí o LemmaS dos dados ao site
              {dados ? `: ${numero(dados.total)} questões de matemática, modelos em teste e uma IA que passa por conferência.` : ", com modelos em teste e uma IA que passa por conferência."}
            </p>
            <Fora className="at-botao" href={REPO}>
              Ver o código
            </Fora>
          </div>
          <ol className={s.etapas}>
            {ETAPAS.map(([nome, texto]) => (
              <li key={nome}>
                <b>{nome}</b>
                {texto}
              </li>
            ))}
          </ol>
        </section>

        <section className={s.projeto} id="resultado">
          <h2>Qual questão ajuda quem acabou de errar?</h2>
          <div className={s.duas}>
            <div className={p.texto}>
              <p>
                A mais parecida no texto nem sempre treina o mesmo raciocínio. Testei juntar o texto, em vetores do BGE-M3, com os lemas que cada questão usa.
              </p>
              <p>Duas pessoas e três IAs deram nota a 65 pares sem saber qual método sugeriu cada um. Texto com lemas ficou na frente.</p>
              <p>
                <b>O limite:</b> são só 8 questões de partida, as mesmas em que a regra foi escolhida, e o ganho veio de uma delas. É pista, não prova. Por isso ainda
                não está no ar.
              </p>
              <Link className="at-botao" href="/sobre/proxima-questao">
                Ver o teste completo
              </Link>
            </div>
            <figure className={p.metodos}>
              <figcaption>
                <b>Qualidade da ordem das sugestões</b>
                nDCG@3 médio. O valor 1 é a ordem perfeita.
              </figcaption>
              <dl>
                {METODOS.map(([nome, valor], i) => (
                  <div key={nome} data-melhor={i === METODOS.length - 1 || undefined}>
                    <dt>{nome}</dt>
                    <dd>
                      <i style={{ width: `${valor * 100}%` }} />
                      <span>{valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </figure>
          </div>
        </section>

        <section id="dados">
          <h2>O dado errado também conta.</h2>
          <div className={s.duas}>
            <div className={p.texto}>
              <p>
                Quase toda questão tinha um lema ligado a ela. Fui conferir, e 75% das ligações apontavam para textos de enchimento. Tirei do site e recomecei a
                classificação, agora com revisão humana.
              </p>
              <p>Desde então, três coisas ficam separadas no banco:</p>
              <dl className={s.separados}>
                <div>
                  <dt>O que o aluno fez</dt>
                  <dd>Fica guardado como chegou.</dd>
                </div>
                <div>
                  <dt>O que a IA achou</dt>
                  <dd>É hipótese, com o nome do modelo que escreveu.</dd>
                </div>
                <div>
                  <dt>O que foi confirmado</dt>
                  <dd>Só vale com gabarito, regra de conta ou uma pessoa.</dd>
                </div>
              </dl>
              <Fora className="at-texto" href={PROJETO_DADOS}>
                Acompanhar a nova classificação
              </Fora>
            </div>
            {linhas.length > 0 && (
              <div className={p.materias}>
                <h3>Questões por matéria</h3>
                <ul className={s.barras}>
                  {linhas.map(([m, n]) => (
                    <li key={m}>
                      <Link href={enderecoBanco(undefined, m)}>
                        <span>{m}</span>
                        <span>{numero(n)}</span>
                        <i style={{ width: `${Math.max(0.6, (n / maior) * 100)}%` }} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        <section className={s.projeto} id="codigo">
          <h2>Cada peça, com o código aberto.</h2>
          <ul className={p.pecas}>
            {PECAS.map(([nome, usa, faz, href]) => (
              <li key={nome}>
                <Fora href={href}>
                  <b>{nome}</b>
                  <span>{faz}</span>
                  <span>{usa}</span>
                </Fora>
              </li>
            ))}
          </ul>
        </section>

        <section id="estado">
          <h2>O que já funciona e o que é teste.</h2>
          <dl className={p.estado}>
            <div>
              <dt>No ar</dt>
              <dd>Banco de questões, lousa, leitura de foto, dicas, simulados e revisão espaçada por SM‑2.</dd>
            </div>
            <div>
              <dt>Em teste</dt>
              <dd>Sugestão da próxima questão por lema e um agendador inspirado no FSRS, ainda sem calibração com alunos.</dd>
            </div>
            <div>
              <dt>Em estudo</dt>
              <dd>Dificuldade por Teoria de Resposta ao Item e previsão do que o aluno já domina.</dd>
            </div>
          </dl>
        </section>
      </main>

      <footer className={s.rodape} id="contato">
        <div>
          <div>
            <h2>Vamos conversar.</h2>
            <p>Estudo Licenciatura em Matemática na UFF e Ciência de Dados. O LemmaS é onde as duas se encontram.</p>
          </div>
          <a className="at-botao" href="mailto:ghmendes@id.uff.br">
            Me escrever
          </a>
        </div>
        <nav aria-label="Rodapé">
          <span>© 2026 LemmaS</span>
          <Fora href="https://www.linkedin.com/in/ghmendes02/">LinkedIn</Fora>
          <Fora href={REPO}>GitHub</Fora>
          <Link href="/landing">Estudar no LemmaS</Link>
          <LinksLegais />
        </nav>
      </footer>
    </div>
  );
}
