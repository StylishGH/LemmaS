import type { Metadata } from "next";
import Link from "next/link";
import { Documento } from "@/components/atlas/Documento";

export const metadata: Metadata = {
  title: "Regras",
  description: "Como funcionam os comentários, a IA, os simulados e o envio de fotos no LemmaS.",
  alternates: { canonical: "/regras" },
};

export default function Pagina() {
  return (
    <Documento titulo="Regras" resumo="Para o LemmaS ser um bom lugar de estudar, para você e para quem está do lado.">
      <section>
        <h2>Nos comentários</h2>
        <ul>
          <li>Pergunte sem vergonha. Dúvida básica também é dúvida.</li>
          <li>Se for corrigir alguém, corrija a conta, não a pessoa.</li>
          <li>Vai contar a resposta? Marque a opção de esconder, para não estragar a questão de quem ainda está tentando.</li>
          <li>Não publique dados pessoais, seus ou de outra pessoa. Todo mundo pode ler.</li>
          <li>Ofensa, assédio, discriminação, propaganda e conteúdo ilegal saem do ar.</li>
        </ul>
        <p>Viu algo assim? Toque em Denunciar no próprio comentário. Uma pessoa lê cada denúncia e decide.</p>
      </section>
      <section>
        <h2>Com a IA</h2>
        <ul>
          <li>Ela dá uma dica por vez, e a resolução inteira só depois que você confirma que quer ver.</li>
          <li>O que ela diz é uma hipótese. Confira, e discorde quando achar que ela errou.</li>
          <li>Não use o LemmaS para responder prova, trabalho avaliado ou concurso enquanto ele acontece.</li>
        </ul>
      </section>
      <section>
        <h2>No simulado</h2>
        <ul>
          <li>As dicas ficam fechadas até você entregar.</li>
          <li>O gabarito aparece só na correção.</li>
        </ul>
      </section>
      <section>
        <h2>Nas fotos e na lousa</h2>
        <ul>
          <li>Mande só a sua resolução: sem rosto, documento, nome completo ou nome de escola.</li>
          <li>Nada de imagem de outra pessoa sem que ela saiba.</li>
        </ul>
      </section>
      <section>
        <h2>Achou um erro na questão?</h2>
        <p>Use o botão de avisar erro, na própria questão. Diga o que está diferente da prova: ajuda muito a corrigir rápido.</p>
      </section>
      <section>
        <h2>E se alguém não cumprir</h2>
        <p>
          Primeiro o comentário sai do ar. Se continuar, ou se for grave, a conta pode ser suspensa, como está nos <Link href="/termos">termos de uso</Link>. Se você acha que erramos com você,
          escreva para <a href="mailto:ghmendes@id.uff.br">ghmendes@id.uff.br</a>.
        </p>
      </section>
    </Documento>
  );
}
