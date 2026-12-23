"use client";

import Link from "next/link";
import { useRef } from "react";
import QuestionDiscussion from "@/components/community/QuestionDiscussion";
import LemaBadge from "@/components/math/LemaBadge";
import { lemaConferido } from "@/lib/lemas";
import { foiAnulada, gabaritoParaMostrar } from "@/lib/gabarito";
import { MathText } from "@/components/math/MathDisplay";
import { hasImageAlternatives } from "@/lib/math-parser";
import { nomeDaProva } from "../banco/FolhaQuestao";
import { ContinuarFiltro } from "../ContinuarFiltro";
import { Figura } from "../Figura";
import { ProsaLema } from "../ProsaLema";
import { Cartao } from "./Cartao";
import { ContaDiverge, EscrevendoExplicacao, ExplicacaoNaoChegou, Leitura, SemGabarito, Trecho } from "./Leitura";
import { quandoRevisar, type Desfecho, type DiagnosticoIaResult, type Question, type SubmitResult } from "./tipos";
import s from "./resolver.module.css";

export type FiltroRevisao = "todas" | "acertos" | "erros" | "em_branco";

export interface ItemRevisao {
  q: Question;
  idx: number;
  desfecho: Desfecho;
  resposta?: string;
  desistiu: boolean;
  parcial: boolean;
  discursiva: boolean;
  sm2?: SubmitResult["sm2"];
}

interface Props {
  treino: boolean;
  itens: ItemRevisao[];
  visiveis: ItemRevisao[];
  minutos: number;
  segundos: number;
  filtro: FiltroRevisao;
  aoFiltrar: (f: FiltroRevisao) => void;
  abertaId: number | null;
  aoAbrir: (id: number) => void;
  explicacoes: Record<number, DiagnosticoIaResult>;
  explicando: Record<number, boolean>;
  semExplicacao: Record<number, boolean>;
  aoExplicar: (q: Question) => void;
  aoRefazer: (ids: number[]) => void;
  aoVoltar: () => void;
  /** A correção saiu, mas a prova não entrou no histórico. */
  naoSalva: boolean;
  salvando: boolean;
  aoSalvar: () => void;
}

const letraDo = (q: Question) => {
  const g = (q.gabarito || "").trim();
  return /^[A-E]$/i.test(g) ? g.toUpperCase() : undefined;
};
const quantas = (n: number, uma: string, varias: string) => `${n} ${n === 1 ? uma : varias}`;

function frase({ q, desfecho, resposta, desistiu, parcial }: ItemRevisao) {
  const certa = letraDo(q);
  if (desfecho === "acerto") return resposta && certa ? `Certa. Você marcou ${resposta}.` : "Certa. Sua resolução foi validada.";
  if (desfecho === "fora")
    return `${resposta ? `Você marcou ${resposta}. ` : ""}${foiAnulada(q.gabarito) ? "Anulada pela banca." : "Ainda não temos o gabarito oficial desta."} Não conta no seu resultado.`;
  if (desfecho === "em_branco") return certa ? `Em branco. O gabarito é ${certa}.` : "Em branco.";
  if (desistiu) return "Errada. Você abriu a resolução completa.";
  if (parcial) return "Certa em parte. Veja o que faltou na resolução.";
  return certa && resposta ? `Errada. Você marcou ${resposta} e o gabarito é ${certa}.` : "Errada. A resolução não foi validada.";
}

export function Resultado({ treino, itens, visiveis, minutos, segundos, filtro, aoFiltrar, abertaId, aoAbrir, explicacoes, explicando, semExplicacao, aoExplicar, aoRefazer, aoVoltar, naoSalva, salvando, aoSalvar }: Props) {
  const folha = useRef<HTMLElement>(null);
  const conta = (d: Desfecho) => itens.filter((x) => x.desfecho === d).length;
  const certas = conta("acerto");
  const erradas = conta("erro");
  const brancas = conta("em_branco");
  const fora = conta("fora");
  const total = itens.length - fora;
  const refazer = itens.filter((x) => x.desfecho === "erro" || x.desfecho === "em_branco").map((x) => x.q.id);
  const aberta = visiveis.find((x) => x.q.id === abertaId) ?? visiveis.find((x) => x.desfecho === "erro") ?? visiveis[0];

  const areas = new Map<string, ItemRevisao[]>();
  for (const x of itens) {
    const nome = x.q.materia || "Sem assunto";
    areas.set(nome, [...(areas.get(nome) ?? []), x]);
  }

  const filtros: [FiltroRevisao, string][] = [
    ["todas", `Todas ${itens.length}`],
    ["erros", `Erradas ${erradas}`],
    ["em_branco", `Branco ${brancas}`],
    ["acertos", `Certas ${certas}`],
  ];

  return (
    <div className="at-pagina">
      <div className={s.fim}>
        <div>
          <h1 className="at-titulo">
            {certas} de {quantas(total, "certa", "certas")}
          </h1>
          <p>
            {quantas(erradas, "errada", "erradas")}, {brancas} em branco, {minutos ? `${minutos} min ` : ""}
            {segundos} s de {treino ? "treino" : "prova"}. Em branco não soma e não desconta.
            {fora > 0 && ` ${fora === 1 ? "Uma questão ficou" : `${fora} questões ficaram`} fora da conta, sem gabarito oficial ou ${fora === 1 ? "anulada" : "anuladas"}.`}
          </p>
          {naoSalva && (
            <p role="alert" className="at-aviso mt-4">
              Este resultado ainda não entrou no seu histórico.{" "}
              <button type="button" className="underline underline-offset-4" onClick={aoSalvar} disabled={salvando}>
                {salvando ? "Salvando…" : "Salvar agora"}
              </button>
            </p>
          )}
        </div>
        <div>
          {refazer.length > 0 && (
            <button type="button" className="at-botao" onClick={() => aoRefazer(refazer)}>
              Refazer {quantas(refazer.length, "questão", "questões")} com ajuda
            </button>
          )}
          <button type="button" className="at-texto" onClick={aoVoltar}>
            Começar outra
          </button>
          <ContinuarFiltro
            reserva={
              <Link href="/questoes" className="at-texto">
                Ir às questões
              </Link>
            }
          />
        </div>
      </div>

      <div className={s.correcao}>
        <div>
          <div className={`at-seg ${s.filtro}`} role="group" aria-label="Quais questões mostrar">
            {filtros.map(([valor, nome]) => (
              <button key={valor} type="button" aria-pressed={filtro === valor} onClick={() => aoFiltrar(valor)}>
                {nome}
              </button>
            ))}
          </div>
          {visiveis.length > 0 ? (
            <>
              <Cartao
                key={filtro}
                corrigido
                atual={aberta?.idx ?? -1}
                ir={(i) => {
                  const x = itens.find((y) => y.idx === i);
                  if (x) aoAbrir(x.q.id);
                  if (window.innerWidth <= 860) requestAnimationFrame(() => folha.current?.scrollIntoView({ block: "start" }));
                }}
                linhas={visiveis.map((x) => ({
                  i: x.idx,
                  marcada: x.resposta,
                  opcoes: Object.keys(x.q.alternativas ?? {}).length,
                  gabarito: letraDo(x.q),
                  semLetra: !letraDo(x.q),
                  respondida: x.desfecho === "acerto" || x.desfecho === "erro",
                  desfecho: x.desfecho,
                }))}
              />
              <div className={s.legenda}>
                <span>
                  <i data-traco />O traço liga o gabarito
                </span>
                <span>
                  <i className="at-bola" />
                  Você acertou
                </span>
                <span>
                  <i className="at-bola" data-errada />
                  Você errou
                </span>
              </div>
            </>
          ) : (
            <p className="at-apoio">Nenhuma questão aqui.</p>
          )}
        </div>

        {aberta && (
          <article ref={folha} className={s.folha} key={aberta.q.id}>
            <h2>Questão {aberta.idx + 1}</h2>
            <p>{frase(aberta)}</p>
            <div className={s.fonte}>
              <span>
                {nomeDaProva(aberta.q)}. <ProsaLema texto={[aberta.q.materia, aberta.q.topico].filter((x, i, l) => x && l.indexOf(x) === i).join(", ")} />.
              </span>
              {lemaConferido(aberta.q) && <LemaBadge lemaCodigo={aberta.q.lema_codigo} lemaId={aberta.q.lema_id} variant="compact" />}
            </div>
            <div className={s.enunciado}>
              <MathText text={aberta.q.enunciado_limpo || aberta.q.enunciado} />
            </div>
            {aberta.q.figura_path && !aberta.q.enunciado.includes("![") && <Figura caminho={aberta.q.figura_path} className={s.figura} />}

            {!!aberta.q.alternativas && Object.keys(aberta.q.alternativas).length > 0 && (
              <ul className={s.alternativas} data-imagens={hasImageAlternatives(aberta.q.alternativas) || undefined}>
                {Object.entries(aberta.q.alternativas).map(([letra, texto]) => {
                  const certa = letraDo(aberta.q) === letra.toUpperCase();
                  const sua = aberta.resposta === letra;
                  return (
                    <li key={letra} data-certa={certa || undefined} data-errada={(sua && !certa) || undefined}>
                      <i>{letra}</i>
                      <MathText text={texto} />
                      {(certa || sua) && <em>{certa ? (sua ? "você acertou" : "gabarito") : "sua resposta"}</em>}
                    </li>
                  );
                })}
              </ul>
            )}
            {!letraDo(aberta.q) && gabaritoParaMostrar(aberta.q.gabarito) && (
              <p className={`${s.gabarito} mt-5`}>
                Gabarito: <MathText text={gabaritoParaMostrar(aberta.q.gabarito)!} />
              </p>
            )}
            {aberta.sm2 && <p className="at-apoio mt-4">Esta questão volta para revisão {quandoRevisar(aberta.sm2)}.</p>}

            {explicacoes[aberta.q.id] ? (
              <Leitura titulo="Explicação" modelo={explicacoes[aberta.q.id].modelo} confianca={explicacoes[aberta.q.id].conta_diverge || explicacoes[aberta.q.id].sem_referencia ? undefined : explicacoes[aberta.q.id].confianca}>
                {explicacoes[aberta.q.id].conta_diverge && <ContaDiverge />}
                {explicacoes[aberta.q.id].sem_referencia && <SemGabarito />}
                <Trecho titulo="Passo a passo" texto={explicacoes[aberta.q.id].diagnostico} />
                <Trecho titulo="Lema que decide" texto={explicacoes[aberta.q.id].dica_proximo_passo} />
              </Leitura>
            ) : (
              <div className={s.miudos}>
                <button type="button" className="at-contorno" onClick={() => aoExplicar(aberta.q)} disabled={explicando[aberta.q.id]}>
                  Pedir a explicação
                </button>
              </div>
            )}
            {explicando[aberta.q.id] && <EscrevendoExplicacao />}
            {semExplicacao[aberta.q.id] && <ExplicacaoNaoChegou />}
            <div className={s.miudos}>
              <QuestionDiscussion key={`simulado-disc-${aberta.q.id}`} questionId={aberta.q.id} />
            </div>
          </article>
        )}
      </div>

      {areas.size > 1 && (
        <section className={s.areas}>
          <h2>Por assunto</h2>
          <ul>
            {[...areas].map(([nome, lista]) => (
              <li key={nome}>
                <b>{nome}</b>
                <span aria-hidden="true">
                  {lista.map((x) => (
                    <i key={x.q.id} className="at-bola" data-errada={x.desfecho === "erro" || undefined} data-branco={x.desfecho === "em_branco" || x.desfecho === "fora" || undefined} />
                  ))}
                </span>
                <span className="tabular-nums">
                  {lista.filter((x) => x.desfecho === "acerto").length} de {lista.filter((x) => x.desfecho !== "fora").length}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
