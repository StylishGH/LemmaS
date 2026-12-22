import type { Metadata } from "next";
import Link from "next/link";
import { Documento } from "@/components/atlas/Documento";

export const metadata: Metadata = {
  title: "Termos de uso",
  description: "O combinado entre você e o LemmaS: conta, conteúdo, IA, pagamento e o que pode encerrar o acesso.",
};

export default function Pagina() {
  return (
    <Documento
      titulo="Termos de uso"
      resumo="O combinado entre você e o LemmaS. Ao criar uma conta, você concorda com o que está aqui. Atualizado em 22 de dezembro de 2026."
    >
      <section>
        <h2>
          <span>1.</span> O que é o LemmaS
        </h2>
        <p>
          Um site para aprender matemática resolvendo: banco de questões de provas, lemas para consultar, lousa para escrever, revisões marcadas e uma IA que dá dicas e comenta a sua
          resolução.
        </p>
        <p>É um projeto independente, feito por Guilherme Henrique Mendes. Não temos ligação com as bancas nem com as instituições que aplicam as provas.</p>
      </section>
      <section>
        <h2>
          <span>2.</span> A sua conta
        </h2>
        <ul>
          <li>Dados verdadeiros e uma conta por pessoa. Ela é só sua: não empreste nem venda o acesso.</li>
          <li>Guarde bem a sua senha e avise a gente se alguém entrar no seu lugar.</li>
          <li>
            Menores de 18 anos usam o site com a concordância de quem cuida deles. Menores de 12, só com o consentimento de um responsável, como explica a{" "}
            <Link href="/privacidade">página de privacidade</Link>.
          </li>
        </ul>
      </section>
      <section>
        <h2>
          <span>3.</span> A IA pode errar
        </h2>
        <p>
          O que a IA escreve é uma hipótese, não uma correção oficial. Confira as contas, e avise quando algo não fechar. Ela não substitui professor, banca nem edital, e o LemmaS não promete
          aprovação em prova nenhuma.
        </p>
        <p>Também trabalhamos para que enunciados e gabaritos estejam certos, mas podem ter falhas. Em caso de dúvida, vale a prova oficial.</p>
      </section>
      <section>
        <h2>
          <span>4.</span> De quem é o quê
        </h2>
        <ul>
          <li>
            <strong>O que você escreve é seu.</strong> Ao comentar, você nos autoriza a mostrar o comentário no site. As suas resoluções continuam só suas.
          </li>
          <li>
            <strong>As questões de provas</strong> pertencem às bancas e aparecem com a prova e o ano, para estudo.
          </li>
          <li>
            <strong>O nome, a logo, o desenho do site e os textos próprios</strong> são do LemmaS. O código publicado no GitHub segue a licença que está lá.
          </li>
        </ul>
      </section>
      <section>
        <h2>
          <span>5.</span> O que não pode
        </h2>
        <ul>
          <li>Copiar o banco em massa com robôs ou outro meio automático.</li>
          <li>Tentar burlar limites, entrar em contas de outras pessoas ou atrapalhar o funcionamento do site.</li>
          <li>Revender o conteúdo ou o acesso.</li>
          <li>
            Descumprir as <Link href="/regras">regras de convivência</Link>, que fazem parte destes termos.
          </li>
        </ul>
      </section>
      <section>
        <h2>
          <span>6.</span> Pagamento e desistência
        </h2>
        <p>
          Hoje não há nada à venda dentro do site. Se isso mudar, o preço e as condições aparecem antes da compra. Você terá 7 dias para desistir e receber tudo de volta, como manda o artigo
          49 do Código de Defesa do Consumidor.
        </p>
        <p>
          Para a nota fiscal, valem os dados que você cadastrar em <Link href="/perfil/faturamento">dados fiscais</Link>.
        </p>
      </section>
      <section>
        <h2>
          <span>7.</span> Quando o acesso pode acabar
        </h2>
        <p>
          Você pode pedir o fim da sua conta quando quiser. Se alguém descumprir estes termos, podemos suspender ou encerrar a conta, dizendo o motivo e ouvindo a pessoa. Em caso de risco para
          outras pessoas ou para o site, a suspensão pode vir primeiro e a conversa, logo depois.
        </p>
      </section>
      <section>
        <h2>
          <span>8.</span> Mudanças no site e nestes termos
        </h2>
        <p>
          O LemmaS está em construção: partes dele podem mudar, sair do ar ou deixar de existir. Se estes termos mudarem de um jeito que afete você, avisamos no site antes de valer.
        </p>
      </section>
      <section>
        <h2>
          <span>9.</span> Lei, foro e contato
        </h2>
        <p>Valem as leis do Brasil. Se houver disputa, você pode usar o foro da cidade onde mora ou o de Niterói, no Rio de Janeiro.</p>
        <p>
          Antes disso, fale com a gente: <a href="mailto:ghmendes@id.uff.br">ghmendes@id.uff.br</a>.
        </p>
      </section>
    </Documento>
  );
}
