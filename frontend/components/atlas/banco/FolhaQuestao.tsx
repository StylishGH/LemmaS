"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MathText } from "@/components/math/MathDisplay";
import { SessaoTerminou, conferirResposta, type RespostaConferida } from "@/lib/conferir-resposta";
import { QuestionDiscussion } from "@/components/community/QuestionDiscussion";
import { AVISO_ANULADA, foiAnulada, gabaritoParaMostrar, mesmaLetra } from "@/lib/gabarito";
import { extrairEnunciadoEAlternativas, hasImageAlternatives } from "@/lib/math-parser";
import { Alternativas } from "../Alternativas";
import { Figura } from "../Figura";
import { ProsaLema } from "../ProsaLema";
import { PedirLogin } from "../resolver/Avisos";
import { quandoRevisar } from "../resolver/tipos";
import r from "../resolver/resolver.module.css";
import s from "./banco.module.css";

export interface Question {
  id: number;
  materia: string;
  topico: string;
  subtopico?: string;
  banca?: string;
  ano?: number;
  dificuldade?: number | null;
  tipo: string;
  enunciado: string;
  gabarito: string;
  figura_path?: string | null;
  edicao?: string;
  etapa?: string;
  tipo_material?: string;
  pais?: string;
  categoria_banca?: string;
  tipo_prova?: string;
  fase_nivel?: string;
  solucao?: string | null;
  estrategias_esperadas?: string | string[] | null;
  lema_id?: number | null;
  lema_codigo?: string | null;
  lema_provenance?: string | null;
}

export const ehDiscursiva = (q: Question) => q.tipo?.toLowerCase() === "discursiva" || !!q.gabarito?.toLowerCase().includes("discursiv");
export const nomeDaProva = (q: Pick<Question, "banca" | "ano">) => [q.banca, q.ano].filter(Boolean).join(" ") || "Banco do LemmaS";

export function Dificuldade({ nivel }: { nivel?: number | null }) {
  if (!nivel) return null;
  return (
    <span className={s.dificuldade} role="img" aria-label={`Dificuldade ${nivel} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} data-cheia={i <= nivel || undefined} />
      ))}
    </span>
  );
}

interface Props {
  q: Question;
  topo: ReactNode;
  naTrilha: boolean;
  aoAlternarTrilha: () => void;
  aoReportar: () => void;
  temConta: boolean;
  conferida?: RespostaConferida;
  aoConferir: (resposta: RespostaConferida) => void;
  /** Convida a criar conta depois da resposta. Uma vez por visita basta. */
  convidar: boolean;
  /** Some na última questão. */
  aoProxima?: () => void;
}

/** A questão aberta ao lado da lista. */
export function FolhaQuestao({ q, topo, naTrilha, aoAlternarTrilha, aoReportar, temConta, conferida, aoConferir, convidar, aoProxima }: Props) {
  const [revelado, setRevelado] = useState(false);
  const [marcada, setMarcada] = useState<string | undefined>(conferida?.letra);
  const [conferindo, setConferindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pedirLogin, setPedirLogin] = useState(false);
  const [abriuEm] = useState(() => Date.now());
  const titulo = useRef<HTMLHeadingElement>(null);
  const acabou = useRef(false);
  const discursiva = ehDiscursiva(q);
  const { corpo, alternativas } = useMemo(() => extrairEnunciadoEAlternativas(q.enunciado, discursiva), [q.enunciado, discursiva]);
  const letras = Object.entries(alternativas);
  const comImagem = hasImageAlternatives(alternativas);
  // Só dá para marcar quando existe uma letra certa entre as que aparecem
  const deMarcar = !discursiva && letras.some(([letra]) => mesmaLetra(letra, q.gabarito));

  // Quem usa teclado ou leitor de tela cai no resultado, e não no começo da página
  useEffect(() => {
    if (!conferida || !acabou.current) return;
    acabou.current = false;
    titulo.current?.focus({ preventScroll: true });
    titulo.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [conferida]);

  const conferir = async () => {
    if (!marcada || conferindo) return;
    setConferindo(true);
    setErro(null);
    try {
      const resposta = await conferirResposta(q, marcada, { temConta, segundos: Math.round((Date.now() - abriuEm) / 1000) });
      acabou.current = true;
      aoConferir(resposta);
    } catch (e) {
      if (e instanceof SessaoTerminou) setPedirLogin(true);
      else setErro((e as Error).message);
    } finally {
      setConferindo(false);
    }
  };
  const detalhes = [
    [q.materia, q.topico, q.subtopico].filter((x, i, l) => x && l.indexOf(x) === i).join(", "),
    q.dificuldade ? `dificuldade ${q.dificuldade} de 5` : "",
    discursiva ? "discursiva" : "",
    q.fase_nivel && q.fase_nivel !== "Geral" ? q.fase_nivel : "",
    q.tipo_prova && q.tipo_prova !== "Oficial" ? q.tipo_prova : "",
  ].filter(Boolean);

  return (
    <>
      {topo}
      <article className={s.questao}>
        <div className={s.enunciado}>
          <MathText text={corpo} />
        </div>
        {q.figura_path && !corpo.includes("![") && !comImagem && <Figura caminho={q.figura_path} className={s.figura} />}
        {deMarcar && (
          <Alternativas
            alternativas={alternativas}
            comImagens={comImagem}
            resposta={marcada}
            letraCerta={conferida || revelado ? q.gabarito.trim().toUpperCase() : undefined}
            conferida={!!conferida}
            travada={!!conferida || revelado || conferindo}
            aoMarcar={setMarcada}
          />
        )}
        {!deMarcar && letras.length > 0 && (
          <ol className={s.alternativas} data-imagens={comImagem || undefined}>
            {letras.map(([letra, texto]) => (
              <li key={letra} data-certa={(revelado && letra.toUpperCase() === q.gabarito?.trim().toUpperCase()) || undefined}>
                <b>{letra}</b>
                <MathText text={texto} />
              </li>
            ))}
          </ol>
        )}
        {deMarcar && !conferida && !revelado && (
          <div className={r.responder}>
            <button type="button" className="at-botao" disabled={!marcada || conferindo} onClick={conferir}>
              {conferindo ? "Conferindo…" : "Conferir"}
            </button>
            {!marcada && <span className="at-apoio">Escolha uma alternativa.</span>}
          </div>
        )}
        {erro && (
          <p role="alert" className="at-aviso">
            {erro}
          </p>
        )}
        {conferida && (
          <div className={`${r.resultado} ${s.corrigida}`}>
            <h3 role="status" tabIndex={-1} ref={titulo}>
              <i className={r.ponto} data-ponto={conferida.acertou ? "cheio" : "vazado"} />
              {conferida.acertou ? "Certa." : "Ainda não."}
            </h3>
            <p className="mt-2">
              Você marcou {conferida.letra}.{!conferida.acertou && ` O gabarito é ${conferida.gabarito}.`}
              {conferida.sm2 && ` Esta questão volta para revisão ${quandoRevisar(conferida.sm2)}.`}
            </p>
            {!temConta && convidar && (
              <p className="mt-2">
                Quer guardar as próximas e saber quando revisar?{" "}
                <Link className="underline underline-offset-4" href={`/login?tab=signup&redirectTo=${encodeURIComponent(window.location.pathname + window.location.search)}`}>
                  Crie sua conta grátis
                </Link>
                .
              </p>
            )}
            <div className={r.responder}>
              {aoProxima && (
                <button type="button" className="at-botao" onClick={aoProxima}>
                  Próxima questão
                </button>
              )}
              <Link className="at-texto" href={`/resolver?id=${q.id}`}>
                {conferida.acertou ? "Ver outros caminhos" : "Refazer com ajuda"}
              </Link>
            </div>
            {temConta && <QuestionDiscussion key={q.id} questionId={q.id} convite={conferida.acertou ? "acertou" : "errou"} />}
          </div>
        )}
        {foiAnulada(q.gabarito) && <p className="at-aviso">{AVISO_ANULADA}</p>}
        <p className="at-apoio">
          {nomeDaProva(q)}. <ProsaLema texto={detalhes.join(", ")} />.
        </p>
        {revelado && !deMarcar && (
          <p className={s.gabarito} role="status">
            Gabarito: <MathText text={gabaritoParaMostrar(q.gabarito) || "sem registro"} />
          </p>
        )}
        <div className={s.miudos}>
          {!discursiva && !conferida && (
            <button type="button" className="at-texto" aria-expanded={revelado} onClick={() => setRevelado(!revelado)}>
              {revelado ? "Esconder o gabarito" : "Ver o gabarito"}
            </button>
          )}
          <button type="button" className="at-texto" onClick={aoReportar}>
            Avisar de um erro
          </button>
          <span className="at-apoio">#{q.id}</span>
        </div>
      </article>
      <div className={s.acoes}>
        <Link className={`${deMarcar ? "at-contorno" : "at-botao"} at-curto`} href={`/resolver?id=${q.id}`}>
          {deMarcar ? "Resolver com ajuda" : "Resolver"}
        </Link>
        <button type="button" className="at-texto" aria-pressed={naTrilha} onClick={aoAlternarTrilha}>
          {naTrilha ? "Tirar da seleção" : "Selecionar"}
        </button>
      </div>
      {pedirLogin && <PedirLogin sessaoCaiu aoFechar={() => setPedirLogin(false)} />}
    </>
  );
}
