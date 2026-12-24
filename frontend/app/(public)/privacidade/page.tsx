import type { Metadata } from "next";
import Link from "next/link";
import { PreferenciasCookies } from "@/components/atlas/AvisoCookies";
import { Documento } from "@/components/atlas/Documento";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Quais dados o LemmaS guarda, para quê, com quem compartilha, quais cookies usa e como pedir a exclusão.",
};

const GUARDADOS: [string, string, string][] = [
  ["Conta (começa com sb-)", "Manter você dentro da sua conta.", "Até você sair"],
  ["lemmas-volta", "Levar você de volta para a mesma página depois de entrar ou criar a conta.", "1 hora"],
  ["lemmas-theme", "Lembrar se você prefere dia ou noite.", "Até você limpar o navegador"],
  ["lemmas-questao-do-mapa", "Abrir a página inicial com uma questão diferente a cada visita.", "Até você limpar o navegador"],
  ["lemmas-consentimento", "Lembrar a sua resposta sobre medição.", "1 ano"],
  ["lemmas_user_profile e outros do perfil", "Abrir o site já com o seu nome, foto e plano de estudo.", "Até você sair"],
  ["lemmas_active_treino, lemmas_active_simulado, lemmas_progresso", "Não perder o treino ou o simulado aberto.", "Até fechar a aba"],
  ["lemmas_lousa", "Não perder o rascunho da lousa se a página recarregar.", "Até fechar a aba"],
];
const MEDICAO: [string, string, string][] = [
  ["_ga e _ga_ mais um código", "Google Analytics: contar visitas e ver até onde as pessoas chegam.", "Até 2 anos"],
  ["lemmas_funnel_session", "Nosso contador: página inicial, banco, resolver e cadastro.", "Até fechar a aba"],
];

function Tabela({ titulo, linhas }: { titulo: string; linhas: [string, string, string][] }) {
  return (
    <table>
      <caption>{titulo}</caption>
      <thead>
        <tr>
          <th scope="col">Nome</th>
          <th scope="col">Para quê</th>
          <th scope="col">Por quanto tempo</th>
        </tr>
      </thead>
      <tbody>
        {linhas.map(([nome, uso, tempo]) => (
          <tr key={nome}>
            <th scope="row">{nome}</th>
            <td>{uso}</td>
            <td>{tempo}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Pagina() {
  return (
    <Documento
      titulo="Privacidade"
      resumo="O que o LemmaS guarda sobre você, para quê, com quem compartilha e como pedir para apagar. Atualizado em 23 de dezembro de 2026."
    >
      <section>
        <h2>O resumo</h2>
        <ul>
          <li>Dá para usar o banco de questões sem criar conta.</li>
          <li>Não vendemos nem alugamos dados de ninguém, e não há anúncios.</li>
          <li>Só medimos a sua visita se você disser sim.</li>
          <li>Você pode pedir uma cópia dos seus dados, ou a exclusão deles, por e-mail.</li>
        </ul>
      </section>

      <section>
        <h2>O que guardamos e para quê</h2>
        <dl>
          <div>
            <dt>Nome, e-mail e foto</dt>
            <dd>Para criar a sua conta e deixar você entrar. Se você entra pelo Google, ele nos passa esses três dados. A senha, quando existe, fica embaralhada: nem nós conseguimos ler.</dd>
          </div>
          <div>
            <dt>CPF</dt>
            <dd>Para manter uma conta por pessoa e, se um dia houver compra, emitir a nota fiscal. Outros alunos nunca veem.</dd>
          </div>
          <div>
            <dt>Escolaridade, objetivo, provas e matérias</dt>
            <dd>Para escolher as questões e o tipo de dica que combinam com você.</dd>
          </div>
          <div>
            <dt>Respostas, tempo, dicas usadas e resoluções</dt>
            <dd>Para montar o seu painel e marcar as revisões. A imagem da lousa ou do caderno só fica guardada se você tem conta, numa área fechada ao público.</dd>
          </div>
          <div>
            <dt>Telefone, data de nascimento e endereço</dt>
            <dd>Só se você preencher os dados fiscais, para a nota. O CEP é consultado no ViaCEP para completar o endereço.</dd>
          </div>
          <div>
            <dt>Comentários e avisos de erro</dt>
            <dd>Os comentários são públicos e aparecem com o seu apelido e a foto do seu perfil, não com o seu nome. Se você entrou com o Google, a foto é a da conta do Google até você trocar. No perfil dá para tirar a foto ou usar um símbolo.</dd>
          </div>
          <div>
            <dt>Uso da conta e segurança</dt>
            <dd>
              Com a conta aberta, registramos a parte do site em que você está e a hora. Para barrar abuso, transformamos o seu endereço de internet (IP) num código, usado para contar pedidos.
            </dd>
          </div>
        </dl>
      </section>

      <section>
        <h2>Por que a lei permite</h2>
        <p>
          A Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018) pede um motivo para cada uso. Os nossos são: prestar o serviço que você pediu, cumprir a lei fiscal, proteger o site
          contra abuso e, na medição de visitas e nos avisos por WhatsApp ou SMS, o seu consentimento, que você pode retirar quando quiser.
        </p>
      </section>

      <section>
        <h2>A IA e a sua resolução</h2>
        <p>
          Quando você pede uma dica ou manda uma resolução, enviamos para um serviço de IA a questão, o seu texto, a imagem e, nas dicas, o seu objetivo de estudo. Não enviamos nome, e-mail nem CPF.
        </p>
        <p>
          <strong>Não escreva dados pessoais na folha.</strong> Alguns desses serviços, nos planos gratuitos, podem usar o que recebem para melhorar os próprios produtos, e pessoas da empresa
          podem ler parte desse material.
        </p>
        <p>O LemmaS não treina modelos de IA com as suas resoluções. Se um dia quisermos fazer isso, vamos pedir antes, em separado.</p>
      </section>

      <section>
        <h2>Com quem compartilhamos</h2>
        <p>Só com os serviços que fazem o site funcionar:</p>
        <ul>
          <li>
            <strong>Supabase:</strong> contas e banco de dados.
          </li>
          <li>
            <strong>Vercel e Render:</strong> hospedagem. Se você permitir, a Vercel também conta visitas às páginas, sem cookies e sem identificar você.
          </li>
          <li>
            <strong>Google, NVIDIA, Groq, OpenRouter, DeepSeek e River:</strong> modelos de IA. Cada pedido vai para o que estiver disponível.
          </li>
          <li>
            <strong>Google:</strong> entrada na conta, se você escolher, e Google Analytics, se você permitir.
          </li>
        </ul>
        <p>Vários desses serviços guardam dados fora do Brasil. Também podemos entregar dados quando a Justiça ou a lei obrigar.</p>
      </section>

      <section id="cookies">
        <h2>Cookies</h2>
        <p>
          Cookies e o armazenamento do navegador são pequenas anotações que o site deixa no seu aparelho. Os necessários ficam sempre ligados. Os de medição só existem depois do seu sim, não
          servem para anúncio e não levam o seu nome nem o que você digitou na busca.
        </p>
        <Tabela titulo="Necessários" linhas={GUARDADOS} />
        <Tabela titulo="Medição, só com o seu sim" linhas={MEDICAO} />
        <div data-acao>
          <PreferenciasCookies className="at-contorno">Mudar a minha escolha</PreferenciasCookies>
        </div>
      </section>

      <section>
        <h2>Por quanto tempo</h2>
        <p>
          Guardamos os dados enquanto a sua conta existir. Quando você pede a exclusão, apagamos tudo, menos o que a lei manda manter, como notas fiscais já emitidas.
        </p>
      </section>

      <section>
        <h2>Menores de idade</h2>
        <p>
          Se você tem menos de 18 anos, leia esta página com quem cuida de você. Menores de 12 só podem ter conta com o consentimento de um dos pais ou do responsável, que pode pedir a
          qualquer hora para ver ou apagar os dados.
        </p>
      </section>

      <section>
        <h2>Os seus direitos</h2>
        <p>
          Pelo artigo 18 da LGPD, você pode saber se tratamos dados seus, receber uma cópia, corrigir, levar para outro serviço, apagar, saber com quem compartilhamos e retirar um
          consentimento. Quase tudo do seu plano você muda direto no <Link href="/perfil">perfil</Link>.
        </p>
        <p>
          Se achar que não resolvemos, você também pode reclamar na <a href="https://www.gov.br/anpd/pt-br">Autoridade Nacional de Proteção de Dados</a>.
        </p>
      </section>

      <section>
        <h2>Fale com a gente</h2>
        <p>
          Quem responde pelos dados é Guilherme Henrique Mendes, que faz o LemmaS. Escreva para <a href="mailto:ghmendes@id.uff.br">ghmendes@id.uff.br</a>, de preferência do mesmo
          e-mail da conta. A resposta sai em até 5 dias úteis.
        </p>
        <p>Se esta página mudar de um jeito que afete você, avisamos no site antes.</p>
      </section>
    </Documento>
  );
}
