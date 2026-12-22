import type { Metadata } from "next";
import { Documento } from "@/components/atlas/Documento";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Quais dados o LemmaS guarda, para quê, com quem compartilha e como pedir a exclusão.",
};

export default function Pagina() {
  return (
    <Documento
      titulo="Política de Privacidade"
      resumo={
        <>
          Última atualização: <strong>Outubro de 2026</strong>. O LEMMAS tem o compromisso inegociável de transparência, privacidade e segurança com seus usuários.
        </>
      }
    >
      <section>
        <h2><span>1.</span> Bases Legais e Coleta de Dados</h2>
        <dl>
          <div>
            <dt>Execução de Contrato e Acesso</dt>
            <dd>Coletamos nome e e-mail para autenticação, controle de sessão e suporte ao usuário.</dd>
          </div>
          <div>
            <dt>Cumprimento de Obrigação Legal e Fiscal</dt>
            <dd>Coletamos CPF, telefone e endereço completo estritamente para faturamento, prevenção a fraudes financeiras e emissão de Notas Fiscais (NFS-e).</dd>
          </div>
          <div>
            <dt>Aprimoramento Pedagógico (Legítimo Interesse)</dt>
            <dd>Coletamos histórico de respostas, acertos, erros e tempos de conclusão para calibrar o motor cognitivo e gerar relatórios de desempenho individual.</dd>
          </div>
        </dl>
      </section>
      <section>
        <h2><span>2.</span> Compartilhamento com Operadores de Dados</h2>
        <ul>
          <li>Não comercializamos nem alugamos dados pessoais a terceiros sob nenhuma hipótese.</li>
          <li>
            Os dados são compartilhados apenas com parceiros essenciais à operação: provedores de infraestrutura de nuvem, serviços de e-mail transacional e processadoras de pagamento seguras.
          </li>
        </ul>
      </section>
      <section>
        <h2><span>3.</span> Segurança da Informação</h2>
        <ul>
          <li>Todas as comunicações ocorrem sob tráfego criptografado via SSL/TLS (HTTPS).</li>
          <li>
            Credenciais sensíveis e dados cadastrais são armazenados com criptografia em repouso e políticas rigorosas de controle de acesso (Row Level Security no Postgres).
          </li>
        </ul>
      </section>
      <section>
        <h2><span>4.</span> Direitos do Titular (Art. 18 da LGPD)</h2>
        <p>
          O usuário pode solicitar a qualquer momento a confirmação de tratamento, correção de dados, portabilidade ou eliminação de informações não obrigatórias por legislação tributária, enviando solicitação para o canal oficial de suporte (<strong>privacidade@lemmas.ai</strong>).
        </p>
      </section>
      <section>
        <h2><span>5.</span> Compartilhamento Seguro e Subprocessadores</h2>
        <p>
          O LEMMAS <strong>NUNCA comercializa, aluga ou cede</strong> dados pessoais a corretores de dados, empresas de publicidade terceirizadas ou corretores de marketing.
        </p>
        <p>
          O compartilhamento ocorre exclusivamente com parceiros tecnológicos essenciais à operação:
        </p>
        <ul>
          <li><strong>Supabase:</strong> Banco de dados relacional criptografado e infraestrutura de autenticação;</li>
          <li><strong>Vercel / Render:</strong> Hospedagem de infraestrutura web com certificação SOC-2;</li>
          <li><strong>Gateways de Pagamento (Asaas, Stripe):</strong> Processamento de transações e emissão de notas fiscais;</li>
          <li><strong>APIs de Modelos de Linguagem (Google Cloud / NVIDIA NIM):</strong> Processamento de prompts pedagógicos sob acordos rígidos de confidencialidade onde os dados do usuário não são usados para treinamento público.</li>
        </ul>
      </section>
      <section>
        <h2><span>6.</span> Canal de Atendimento e Encarregado (DPO)</h2>
        <p>
          Para esclarecer dúvidas sobre esta Política, exercer seus direitos da LGPD ou solicitar a exclusão definitiva da sua conta e dados associados, entre em contato diretamente com o nosso Encarregado de Proteção de Dados (DPO):
        </p>
        <div>
          <p><strong>Encarregado pelo Tratamento de Dados (DPO):</strong> Equipe de Segurança & Privacidade LEMMAS</p>
          <p><strong>E-mail de Contato:</strong> <a href="mailto:privacidade@lemmas.ai">privacidade@lemmas.ai</a></p>
          <p><strong>Tempo máximo de resposta:</strong> Até 5 (cinco) dias úteis.</p>
        </div>
      </section>
    </Documento>
  );
}
