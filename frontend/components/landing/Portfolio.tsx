import Image from "next/image";
import Link from "next/link";
import { LinksLegais } from "@/components/atlas/AvisoCookies";
import { BotaoNoite } from "@/components/atlas/BotaoNoite";
import { Marca } from "@/components/atlas/Marca";
import { PROJETO_DADOS, REPO } from "@/lib/repositorios";
import { CampoQuestoes } from "./CampoQuestoes";
import { Piloto } from "./Piloto";
import { numero } from "./dados";
import { ENCHIMENTO, SEM_LEMA, TOTAL } from "./portfolio-dados";
import s from "./landing.module.css";
import p from "./portfolio.module.css";

/** Os nove objetivos do projeto de dados, na ordem. O primeiro está em andamento. */
const PLANO = [
  ["Quanto do banco está certo?", "Base recriada com um comando e nenhum lema de enchimento"],
  ["Um modelo simples classifica pelo enunciado?", "F1 macro de 0,80 em matéria"],
  ["A IA chega ao gabarito?", "80% de acerto em provas militares de 2026"],
  ["O lema se acha pela resolução ou pelo enunciado?", "90% de precisão nas ligações publicadas"],
  ["Uma fórmula supera embeddings sozinhos?", "Vencer em nDCG@3"],
  ["Qual é a melhor questão para revisar?", "2 úteis entre as 3 primeiras"],
  ["Buscar o lema melhora a dica?", "Menos erros, sem revelar a resposta"],
  ["Dá para revisar o lema sem repetir a questão?", "Fluxo testado de ponta a ponta"],
  ["Uma questão nova acha seu lugar sozinha?", "Até 5% de erro nas que entram direto"],
];

const arquivo = (caminho: string) => `${REPO}/blob/main/${caminho}`;
const PECAS = [
  ["Diagnóstico e plano", "O painel, as nove metas e os arquivos do piloto", "Repositório", PROJETO_DADOS],
  ["Das provas ao banco", "Python, Pandas e PyMuPDF, com IA só para fórmula quebrada", "Documento", arquivo("docs/data-pipeline.md")],
  ["Segurança dos dados", "Postgres com regras de acesso linha por linha", "SQL", arquivo("data/schemas/04_production_rls_hardening.sql")],
  ["IA em produção", "FastAPI que escolhe o modelo pelo trabalho e troca quando um cai", "Python", arquivo("backend/app/services/mathai/gateway.py")],
  ["Conferência da conta", "SymPy refaz o passo, sem depender da IA", "Python", arquivo("backend/app/services/mathai/arithmetic.py")],
  ["Revisão espaçada", "SM‑2 calcula o dia em que cada questão volta", "TypeScript", arquivo("frontend/lib/sm2.ts")],
];

const Fora = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

export function Portfolio() {
  return (
    <div className={s.pagina}>
      <header className={`${s.topo} ${p.noite}`}>
        <Marca href="/portfolio" rotulo="LemmaS por dentro, início" />
        <nav aria-label="Nesta página">
          <a href="#teste">O teste</a>
          <a href="#plano">O plano</a>
          <a href="#codigo">Código</a>
          <a href="#contato">Contato</a>
        </nav>
        <Link href="/landing" className={s.entrar}>
          Quero estudar
        </Link>
        <BotaoNoite />
      </header>

      <main>
        <section className={`${p.noite} ${p.abertura}`}>
          <h1>
            <span>O número era bom.</span> <span>Os dados, não.</span>
          </h1>
          <CampoQuestoes>
            <p>Sou Guilherme Henrique. No meu banco de matemática, 98,8% das questões tinham um lema ligado. Fui ler os lemas, e a maioria não dizia nada.</p>
          </CampoQuestoes>
        </section>

        <section className={p.descoberta} id="descoberta">
          <h2>O painel media se existia. Não se fazia sentido.</h2>
          <div className={p.quadro}>
            <div>
              <Image
                src="/images/painel-base-crua.webp"
                width={1315}
                height={745}
                sizes="(max-width: 640px) 330vw, 1320px"
                alt="Painel do Power BI da fase 1. O cartão marcado mostra 1,2% das questões sem lema associado."
              />
              <i />
            </div>
          </div>
          <div className={p.achado}>
            <div>
              <p>Fiz este painel no Power BI. Só 1,2% das questões apareciam sem lema, e parecia resolvido. Aí abri o catálogo e encontrei isto, ligado a 45 questões:</p>
              <p className={p.falso}>“Lema Combinatório Tático: Padrão #103”</p>
              <p>Não é um lema. É um nome gerado para encher a tabela. Uma consulta mostrou o tamanho do problema.</p>
            </div>
            <div>
              <div className={p.sql}>
                <pre tabIndex={0} aria-label="Consulta SQL">
                  <b>select</b> count(*){"\n"}
                  <b>from</b> questoes q{"\n"}
                  <b>join</b> lemmas l{"\n"}
                  {"  "}
                  <b>on</b> l.codigo = q.lema_codigo{"\n"}
                  <b>where</b> l.titulo ~ {"'#\\s*[0-9]+'"};
                </pre>
                <p>
                  <span>Ligações para enchimento</span>
                  <b>
                    {numero(ENCHIMENTO)} de {numero(TOTAL - SEM_LEMA)}
                  </b>
                </p>
              </div>
              <p className={p.fonte}>Contagem de 23 de dezembro de 2026.</p>
            </div>
          </div>
        </section>

        <section id="teste" className={p.teste}>
          <h2>Com o lema certo, a próxima questão melhora?</h2>
          <p>
            Quem erra precisa treinar a mesma ideia, não as mesmas palavras. Comparei duas formas de sugerir, em 8 questões. Escolha uma e veja o que cada forma indicou.
          </p>
          <Piloto />
          <div className={p.limite}>
            <p>Em 7 das 8, nada mudou. O ganho inteiro veio de uma questão.</p>
            <div>
              <p>
                Na média, a nota foi de 0,83 para 0,92. Tirando essa questão, os dois jeitos empatam. E a regra foi escolhida nas mesmas 8 em que foi testada. É pista, não
                prova, e por isso a sugestão ainda não está no ar.
              </p>
              <p className={p.fonte}>
                Nota: nDCG@3. Texto comparado com BGE‑M3. Duas pessoas e três IAs avaliaram 65 pares de 0 a 3, sem saber qual método sugeriu cada um. Dois enunciados tinham
                defeito. Sem eles, a nota vai de 0,70 para 0,79.
              </p>
              <Link className="at-texto" href="/sobre/proxima-questao">
                Ver o teste completo
              </Link>
            </div>
          </div>
        </section>

        <section id="plano" className={`${p.noite} ${p.plano}`}>
          <h2>Nove perguntas, com a meta escrita antes.</h2>
          <ol>
            {PLANO.map(([pergunta, meta], i) => (
              <li key={pergunta}>
                <span>
                  <b>{pergunta}</b>
                  {i === 0 && <em> (em andamento)</em>}
                </span>
                <span>{meta}</span>
              </li>
            ))}
          </ol>
        </section>

        <section id="codigo">
          <h2>Onde está cada coisa.</h2>
          <ul className={p.pecas}>
            {PECAS.map(([nome, faz, formato, href]) => (
              <li key={nome}>
                <Fora href={href}>
                  <b>{nome}</b>
                  <span>{faz}</span>
                  <span>{formato}</span>
                </Fora>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={`${s.rodape} ${p.fim}`} id="contato">
        <div>
          <div>
            <h2>Vamos conversar?</h2>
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
