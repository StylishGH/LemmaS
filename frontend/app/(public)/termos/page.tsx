import type { Metadata } from "next";
import Link from "next/link";
import { Documento } from "@/components/atlas/Documento";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description: "As regras de uso do LemmaS para estudantes, assinantes e parceiros.",
};

export default function Pagina() {
  return (
    <Documento
      titulo="Termos de Uso"
      resumo={
        <>
          Última atualização: <strong>Outubro de 2026</strong>. Aplicável a todos os usuários, estudantes, assinantes e parceiros da plataforma <strong>LEMMAS</strong>.
        </>
      }
    >
      <section>
        <h2><span>1.</span> Objeto da Plataforma e Finalidade Educacional</h2>
        <p>
          O <strong>LEMMAS</strong> (operado pela MathAI Engine) é um ecossistema cognitivo dedicado ao aprendizado, treinamento analítico, resolução estruturada de problemas matemáticos e preparação para exames militares e acadêmicos de alta exigência.
        </p>
        <p>
          A plataforma oferece ferramentas de repetição espaçada determinística (SM-2 e FSRS-v4), tutoria socrática baseada em inteligência artificial multimodal, diagnóstico de raciocínio passo a passo e banco indexado de questões e teoremas fundamentais.
        </p>
      </section>
      <section>
        <h2><span>2.</span> Propriedade Intelectual e Proteção contra Scraping</h2>
        <p>
          Todos os elementos que compõem o LEMMAS — incluindo, mas não se limitando a: códigos-fonte, algoritmos de agendamento, grafos de conhecimento de lemas matemáticos, formulações didáticas, resoluções autorais, identidade visual, marca e design editorial — são de propriedade intelectual exclusiva do LEMMAS e de seus criadores.
        </p>
        <div>
          <p>
            É estritamente vedado:
          </p>
          <ul>
            <li>Qualquer tipo de raspagem automatizada de dados (web scraping, crawlers, harvest de APIs não documentadas);</li>
            <li>Engenharia reversa ou descompilação dos motores de avaliação e modelos cognitivos;</li>
            <li>Revenda, redistribuição ou compartilhamento comercial de materiais pedagógicos proprietários.</li>
          </ul>
        </div>
      </section>
      <section>
        <h2><span>3.</span> Acesso, Criação de Contas e Individualidade</h2>
        <p>
          O cadastro no LEMMAS exige o fornecimento de credenciais válidas e verídicas. O acesso à conta é <strong>estritamente individual e intransferível</strong>.
        </p>
        <p>
          O compartilhamento simultâneo de credenciais com terceiros ou a utilização de uma mesma conta por múltiplos estudantes acarreta a detecção por telemetria e a <strong>suspensão preventiva imediata do acesso</strong>, sem direito a ressarcimento.
        </p>
      </section>
      <section>
        <h2><span>4.</span> Planos Pagos e Reembolso</h2>
        <ul>
          <li>As assinaturas e compras avulsas seguem os valores vigentes no checkout.</li>
          <li>
            Conforme o <strong>Artigo 49 do Código de Defesa do Consumidor (CDC)</strong>, o usuário poderá solicitar o cancelamento e reembolso integral em até <strong>7 (sete) dias corridos</strong> a partir da confirmação do primeiro pagamento.
          </li>
          <li>
            Para cumprimento das obrigações fiscais e emissão de Nota Fiscal Eletrônica (NFS-e), o usuário cadastrará seus dados fiscais na seção de{" "}
            <Link href="/perfil/faturamento">
              Faturamento
            </Link>.
          </li>
        </ul>
      </section>
      <section>
        <h2><span>5.</span> Rescisão</h2>
        <p>
          O descumprimento de qualquer cláusula autoriza o <strong>LEMMAS</strong> a encerrar ou suspender o acesso do usuário à plataforma sem prejuízo de eventuais reparações legais.
        </p>
      </section>
      <section>
        <h2><span>6.</span> Uso Ético dos Modelos de Inteligência Artificial</h2>
        <p>
          O MathAI Engine atua como um <em>tutor socrático</em> pedagógico, projetado para orientar o raciocínio matemático e a autonomia analítica. O estudante compromete-se a:
        </p>
        <ul>
          <li>Não utilizar a plataforma para obter respostas em avaliações oficiais ao vivo ou fraudes acadêmicas;</li>
          <li>Não submeter conteúdos ilícitos, ofensivos ou que violem direitos de terceiros em imagens ou rascunhos para OCR;</li>
          <li>Compreender que as hipóteses geradas por inteligência artificial são instrumentos de suporte e não substituem o rigor das bancas examinadoras.</li>
        </ul>
      </section>
      <section>
        <h2><span>7.</span> Legislação Aplicável e Foro</h2>
        <p>
          Estes Termos de Uso são regidos e interpretados segundo as leis da República Federativa do Brasil. Para a solução de quaisquer controvérsias decorrentes deste contrato, as partes elegem o foro da Comarca do domicílio do usuário consumidor ou o Foro da Comarca de Niterói/RJ.
        </p>
      </section>
    </Documento>
  );
}
