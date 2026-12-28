"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Caminho, LemasUsados, NOMES, type Tipo } from "@/components/atlas/caminhos/Caminho";
import { Conversa } from "@/components/atlas/caminhos/Conversa";
import { MathText } from "@/components/math/MathDisplay";
import { LIMITE_ENUNCIADO, LIMITE_MINHA_RESPOSTA } from "@/lib/apoio-da-questao";
import { compararEnunciado, SemConta, type CaminhosLivres, type TrocaCaminhos } from "@/lib/caminhos";
import { useUserProfile } from "@/lib/use-user";
import s from "@/components/atlas/opinioes.module.css";

interface Comparacao {
  enunciado: string;
  minha: string;
  caminhos: CaminhosLivres;
  conversa: TrocaCaminhos[];
}

const EXEMPLO: Comparacao = {
  enunciado: "Um triângulo retângulo tem catetos de 6 cm e 8 cm. Quanto mede o raio da circunferência inscrita nele?",
  minha: "",
  conversa: [],
  caminhos: {
    porQueFunciona:
      "### Divida em três triângulos\nLigue o centro da circunferência aos três vértices. Cada pedaço tem um lado como base e o raio $r$ como altura:\n$$S = \\frac{a r}{2} + \\frac{b r}{2} + \\frac{c r}{2} = p \\cdot r$$\nAqui $p$ é a metade do perímetro.\n### Meça o triângulo\n- Hipotenusa: $\\sqrt{6^2 + 8^2} = 10$ cm\n- Área: $S = \\frac{6 \\cdot 8}{2} = 24$ cm²\n- Metade do perímetro: $p = \\frac{6 + 8 + 10}{2} = 12$ cm\n### Isole o raio\n$$r = \\frac{S}{p} = \\frac{24}{12} = 2 \\text{ cm}$$",
    atalho:
      "### Veja o quadrado no canto\nNo ângulo reto, os dois raios formam um quadrado de lado $r$. O que sobra dos catetos cabe certinho na hipotenusa:\n$$(6 - r) + (8 - r) = 10$$\n### Faça uma conta só\n$$r = \\frac{6 + 8 - 10}{2} = 2 \\text{ cm}$$",
    resposta: "$2$ cm",
    usarIdeia: "Serve para qualquer triângulo, com ou sem ângulo reto, desde que você saiba a área e os lados.",
    usarAtalho: "Resolve em uma linha, mas só no triângulo retângulo. Sem o ângulo reto não existe o quadrado do canto.",
    confere: null,
    desvio: "",
    diverge: false,
    semGabarito: true,
    lemaDaQuestao: null,
    lemasUsados: [
      { codigo: "LEMA-0072", titulo: "Área do triângulo com inraio e semiperímetro" },
      { codigo: "LEMA-0033", titulo: "Segmentos de tangência do círculo inscrito" },
    ],
  },
};

/** O que a pessoa escreveu antes de sair para entrar na conta. */
const RASCUNHO = "lemmas-segunda-opiniao";
const semAvisos = () => () => {};
const rascunhoGuardado = () => {
  try {
    return sessionStorage.getItem(RASCUNHO);
  } catch {
    return null;
  }
};
const lerRascunho = (guardado: string | null) => {
  try {
    const { enunciado, minha } = JSON.parse(guardado ?? "{}");
    return { enunciado: typeof enunciado === "string" ? enunciado : "", minha: typeof minha === "string" ? minha : "" };
  } catch {
    return { enunciado: "", minha: "" };
  }
};
const TIPOS = Object.keys(NOMES) as Tipo[];
const VEREDITO: Record<string, string> = {
  true: "A sua resposta bate: ",
  false: "A sua resposta não bate: ",
  duvida: "A IA não teve certeza sobre a sua: ",
  null: "Não deu para comparar com a sua: ",
};
const FALHA = "Não chegou. Confira a internet e tente de novo.";

export default function OpinioesPage() {
  const { isAuthenticated, loading } = useUserProfile();
  const rascunho = useSyncExternalStore(semAvisos, rascunhoGuardado, () => null);
  const [digitado, setDigitado] = useState<{ enunciado?: string; minha?: string }>({});
  const { enunciado, minha } = { ...lerRascunho(rascunho), ...digitado };
  const [comparacao, setComparacao] = useState<Comparacao | null>(null);
  const [aberto, setAberto] = useState<Tipo>("ideia");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [sessaoCaiu, setSessaoCaiu] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const resultado = useRef<HTMLElement>(null);
  const semConta = sessaoCaiu || (!loading && !isAuthenticated);

  // Só depois que o resultado novo está na página. Pergunta feita embaixo dele não rola de novo
  const chegou = comparacao?.caminhos;
  useEffect(() => {
    if (!chegou) return;
    resultado.current?.scrollIntoView({ block: "start" });
    resultado.current?.focus({ preventScroll: true });
  }, [chegou]);

  const guardarRascunho = () => {
    try {
      sessionStorage.setItem(RASCUNHO, JSON.stringify({ enunciado, minha }));
    } catch {}
  };

  const comparar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    const texto = enunciado.trim();
    if (texto.length < 10) {
      setErro("Escreva a questão completa para comparar.");
      campo.current?.focus();
      return;
    }
    setErro("");
    setOcupado(true);
    try {
      const caminhos = await compararEnunciado(texto, minha.trim());
      setComparacao({ enunciado: texto, minha: minha.trim(), caminhos, conversa: [] });
      setDigitado((d) => ({ enunciado, minha, ...d }));
      try {
        sessionStorage.removeItem(RASCUNHO);
      } catch {}
      setAberto("ideia");
    } catch (e) {
      if (e instanceof SemConta) setSessaoCaiu(true);
      else setErro((e instanceof Error && e.message) || FALHA);
    } finally {
      setOcupado(false);
    }
  };

  const { caminhos, ...visto } = comparacao ?? EXEMPLO;
  const textos = { ideia: caminhos.porQueFunciona, atalho: caminhos.atalho };
  const usos = { ideia: caminhos.usarIdeia, atalho: caminhos.usarAtalho };

  return (
    <div className="at-pagina">
      <h1 className="at-titulo">Dois caminhos para a mesma questão</h1>
      <p className="mt-3 max-w-[62ch]">Traga uma questão de qualquer lugar. A IA mostra por que a conta funciona, o jeito mais rápido e, se você já resolveu, diz se a sua resposta bate.</p>

      <form className={s.pedido} onSubmit={comparar} noValidate>
        <label className={s.enunciado}>
          <span>A questão</span>
          <textarea
            ref={campo}
            rows={5}
            maxLength={LIMITE_ENUNCIADO}
            value={enunciado}
            onChange={(e) => setDigitado((d) => ({ ...d, enunciado: e.target.value }))}
            placeholder="Cole ou escreva o enunciado inteiro, com as alternativas se tiver."
            aria-invalid={erro ? true : undefined}
          />
        </label>
        <div className={s.lado}>
          <label>
            <span>A sua resposta, se já tem uma</span>
            <input type="text" maxLength={LIMITE_MINHA_RESPOSTA} value={minha} onChange={(e) => setDigitado((d) => ({ ...d, minha: e.target.value }))} placeholder="Ex.: 2 cm, ou letra C" autoComplete="off" />
          </label>
          {semConta ? (
            <Link href="/login?redirectTo=%2Fopinioes" className="at-botao" onClick={guardarRascunho}>
              Entrar e comparar
            </Link>
          ) : (
            <button type="submit" className="at-botao" disabled={ocupado}>
              {ocupado ? "Resolvendo…" : "Comparar"}
            </button>
          )}
        </div>
      </form>
      <p className="mt-3 min-h-[24px]" role="status">
        {ocupado ? "A IA está resolvendo dos dois jeitos. Pode levar meio minuto." : sessaoCaiu ? "A sua sessão terminou. Entre de novo: o que você escreveu fica guardado." : semConta ? "Precisa de conta, que é grátis. O que você escrever fica guardado enquanto entra." : ""}
      </p>
      {erro && (
        <p role="alert" data-erro className="at-aviso mt-3 max-w-3xl">
          {erro}
        </p>
      )}

      <section ref={resultado} tabIndex={-1} className={s.resultado} aria-busy={ocupado} aria-label={comparacao ? "Os dois caminhos da sua questão" : "Exemplo"}>
        <div className={s.partida}>
          <i className="at-bola" data-rota aria-hidden="true" />
          <div>
            <p>{comparacao ? "Escrito pela IA, pode ter erro. Confira as contas." : "Um exemplo, escrito por nós"}</p>
            <MathText text={visto.enunciado} className={s.questao} />
          </div>
        </div>

        <div className={`at-seg ${s.escolha}`} role="radiogroup" aria-label="Qual caminho ler">
          {TIPOS.map((t) => (
            <label key={t}>
              <input type="radio" name="caminho" checked={aberto === t} onChange={() => setAberto(t)} />
              {NOMES[t]}
            </label>
          ))}
        </div>
        <div className={s.lados} data-aberto={aberto}>
          {TIPOS.map((t) => (
            <Caminho key={t} tipo={t} texto={textos[t]} comTitulo />
          ))}
        </div>

        <div className={s.chegada}>
          <i className="at-bola" data-rota aria-hidden="true" />
          <div>
            {caminhos.resposta && (
              <p>
                Os dois chegam em <MathText text={caminhos.resposta} className={s.valor} />
              </p>
            )}
            {visto.minha && (
              <div className={s.minha}>
                <i className="at-bola" data-errada={caminhos.confere === true ? undefined : true} aria-hidden="true" />
                <div>
                  <b>
                    {VEREDITO[String(caminhos.confere)]}
                    <MathText text={visto.minha} />
                  </b>
                  {caminhos.desvio && <MathText text={caminhos.desvio} />}
                  {caminhos.confere === "duvida" && <p>Ela pode estar enganada. Confira cada passo dos dois caminhos antes de trocar a sua resposta.</p>}
                </div>
              </div>
            )}
          </div>
        </div>

        {TIPOS.some((t) => usos[t]) && (
          <div className={s.usar}>
            <h2>Qual usar</h2>
            <dl>
              {TIPOS.filter((t) => usos[t]).map((t) => (
                <div key={t} data-tipo={t}>
                  <dt>{NOMES[t]}</dt>
                  <dd>
                    <MathText text={usos[t]} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {caminhos.lemasUsados.length > 0 && (
          <div className={s.extra}>
            <LemasUsados lemas={caminhos.lemasUsados} />
          </div>
        )}
        {comparacao && (
          <div className={s.extra}>
            <Conversa
              key={comparacao.enunciado}
              alvo={{ enunciado: comparacao.enunciado }}
              caminho={TIPOS.map((t) => `${NOMES[t]}:\n${textos[t].slice(0, 1900)}`).join("\n\n")}
              rotulo="Ficou alguma dúvida nos dois caminhos?"
              conversa={comparacao.conversa}
              aoResponder={(conversa) => setComparacao({ ...comparacao, conversa })}
            />
          </div>
        )}
      </section>
    </div>
  );
}
