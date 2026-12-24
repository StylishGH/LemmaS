"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ContinuarFiltro } from "@/components/atlas/ContinuarFiltro";
import { Enunciado } from "@/components/atlas/Enunciado";
import { MapaRevisoes } from "@/components/atlas/MapaRevisoes";
import { Vistas } from "@/components/atlas/Vistas";
import s from "@/components/atlas/painel.module.css";
import {
  MAX_REVISAO,
  PAINEL_VAZIO,
  areaMaisFraca,
  areaDaMateria,
  escolherNovas,
  fonteDaQuestao,
  haQuanto,
  minutosPrevistos,
  proximaVolta,
  quandoVolta,
  rotaDeHoje,
  tempoPorExtenso,
  type DadosPainel,
  type Ponto,
} from "@/lib/painel";
import { obterFiltrosApiPerfil } from "@/lib/pedagogical-engine";
import { resumirEnunciado } from "@/lib/resumo-enunciado";
import { CommentAvatar } from "@/components/community/CommentAvatar";
import { comoChamar, useApelido } from "@/lib/use-apelido";
import { useUserProfile } from "@/lib/use-user";

interface Candidata {
  id: number;
  banca: string | null;
  ano: number | null;
  materia: string | null;
  topico: string | null;
  enunciado: string;
}

const maiuscula = (t: string) => t[0].toUpperCase() + t.slice(1);
const lista = (itens: string[]) => new Intl.ListFormat("pt-BR").format(itens);

const VISTAS = [
  { id: "hoje", nome: "Hoje" },
  { id: "mapa", nome: "Mapa" },
  { id: "desempenho", nome: "Desempenho" },
] as const;
/** Linhas da fila à vista. O resto entra na revisão, mas não enche a tela. */
const FILA_VISIVEL = 5;

export default function PainelPage() {
  return (
    <Suspense>
      <Painel />
    </Suspense>
  );
}

function Painel() {
  // Uma conta por pessoa: quem entrou pelo Google e fechou o cadastro termina ele antes de abrir o painel
  const { faltaCpf } = useUserProfile();
  const roteador = useRouter();
  useEffect(() => {
    if (faltaCpf) roteador.replace("/onboarding");
  }, [faltaCpf, roteador]);

  const router = useRouter();
  const caminho = usePathname();
  const pedida = useSearchParams().get("ver");
  const { profile, isAuthenticated, loading: carregandoConta } = useUserProfile();
  const nome = comoChamar(useApelido(), profile.nome);
  const [dados, setDados] = useState<DadosPainel | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [candidatas, setCandidatas] = useState<Candidata[]>([]);

  useEffect(() => {
    if (carregandoConta) return;
    const controle = new AbortController();
    fetch("/api/dashboard/metrics", { cache: "no-store", signal: controle.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((d: DadosPainel) => {
        setDados(d);
        setFalhou(false);
      })
      .catch(() => {
        if (!controle.signal.aborted) setFalhou(true);
      });
    return () => controle.abort();
  }, [carregandoConta, profile.id, tentativa]);

  // Texto estável: o perfil troca de referência a cada leitura e refaria a busca.
  const filtros = useMemo(() => {
    const { materia, banca, categoria_banca } = obterFiltrosApiPerfil(profile);
    return JSON.stringify({ materia, banca, categoria_banca });
  }, [profile]);

  useEffect(() => {
    if (carregandoConta) return;
    const controle = new AbortController();
    const temFiltro = filtros !== "{}";
    fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // A API embaralha só o que o limite deixou passar: 60 dá variedade de áreas.
      body: JSON.stringify({ ...(temFiltro ? { filters: JSON.parse(filtros) } : {}), limit: 60, shuffle: true }),
      signal: controle.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => setCandidatas(d?.questoes ?? []))
      .catch(() => {});
    return () => controle.abort();
  }, [carregandoConta, filtros]);

  const painel = dados ?? PAINEL_VAZIO;
  const rota = useMemo(() => rotaDeHoje(painel.pontos), [painel]);
  const novas = useMemo(() => (dados || falhou ? escolherNovas(candidatas, painel) : []), [candidatas, dados, falhou, painel]);
  const erradas = painel.pontos.filter((p) => !p.certa).slice(0, MAX_REVISAO);

  const treinar = (pontos: Ponto[], nome: string) => {
    const ids = pontos.map((p) => p.id);
    sessionStorage.setItem(
      "lemmas_active_treino",
      JSON.stringify({ modo: "treino", inicio: Date.now(), ids, nome, totalQuestoes: ids.length, manterOrdem: true }),
    );
    router.push(`/resolver?session=treino&total=${ids.length}`);
  };

  const estado = falhou ? "falha" : !dados ? "carregando" : !dados.autenticado ? "visitante" : dados.total === 0 && dados.pontos.length === 0 ? "nova" : "pronto";

  const vista = estado === "pronto" ? VISTAS.find((v) => v.id === pedida)?.id ?? "hoje" : "hoje";

  return (
    <div className={s.pagina} aria-busy={estado === "carregando"}>
      {estado === "pronto" && (
        <Vistas rotulo="Partes do painel" atual={vista} itens={VISTAS.map((v) => ({ ...v, href: v.id === "hoje" ? caminho : `${caminho}?ver=${v.id}` }))} />
      )}

      {estado === "carregando" && (
        <section className={s.topo}>
          <div><h1>Abrindo seu painel</h1><p>Buscando suas respostas.</p></div>
        </section>
      )}

      {estado === "falha" && (
        <section className={s.topo}>
          <div role="alert">
            <h1>Não deu para abrir seu painel</h1>
            <p>Suas respostas continuam guardadas. Tente de novo em alguns segundos.</p>
          </div>
          <div className={s.acoes}>
            <button type="button" className="at-botao" onClick={() => { setFalhou(false); setDados(null); setTentativa(tentativa + 1); }}>Tentar de novo</button>
          </div>
        </section>
      )}

      {(estado === "visitante" || estado === "nova") && (
        <section className={s.topo}>
          <div className={s.eu}>
            {isAuthenticated && <MeuRosto nome={nome} foto={profile.fotoUrl} />}
            <div>
              <h1>Comece por uma questão</h1>
              <p>{estado === "visitante" ? "Com uma conta, este painel mostra seu acerto, seu tempo e o que rever." : <><b>{nome}</b>, depois da primeira resposta, seu acerto, seu tempo e o que rever aparecem aqui.</>}</p>
            </div>
          </div>
          <div className={s.acoes}>
            {estado === "visitante" ? (
              <>
                <Link className="at-botao" href="/login?tab=signup">Criar conta</Link>
                <Link className="at-texto" href="/login">Já tenho conta</Link>
              </>
            ) : (
              <Link className="at-botao" href={novas[0] ? `/resolver?id=${novas[0].id}` : "/questoes"}>Resolver a primeira</Link>
            )}
          </div>
        </section>
      )}

      {estado === "pronto" && vista === "hoje" && (
        <>
          <section className={s.topo}>
            <div className={s.eu}>
              <MeuRosto nome={nome} foto={profile.fotoUrl} />
              <Hoje painel={painel} rota={rota} nome={nome} />
            </div>
            <div className={s.acoes}>
              {rota.length > 0
                ? <button type="button" className="at-botao" onClick={() => treinar(rota, "Revisão de hoje")}>Começar a revisão</button>
                : <Link className="at-botao" href="/questoes">Escolher uma questão</Link>}
              <ContinuarFiltro />
            </div>
          </section>
          <Numeros painel={painel} />
          {rota.length > 0 && <Fila rota={rota} />}
        </>
      )}

      {estado === "pronto" && vista === "mapa" && (
        <>
          <section className={s.topo}>
            <div>
              <h1>Quando cada questão volta</h1>
              <p>Cada ponto é uma questão que você já respondeu. Acertou, ela demora mais para voltar. Errou, volta logo.</p>
            </div>
          </section>
          <MapaRevisoes dados={painel} rota={rota} aviso="Os pontos aparecem conforme você resolve." />
        </>
      )}

      {estado === "pronto" && vista === "desempenho" && (
        <>
          <section className={s.topo}>
            <Resumo painel={painel} />
          </section>
          <div className={s.duas}>
            <PorArea areas={painel.areas} />
            <Erros erros={painel.erros}>
              {erradas.length > 0 && (
                <button type="button" className="at-contorno" onClick={() => treinar(erradas, "Refazer erradas")}>
                  {erradas.length === 1 ? "Refazer a errada" : `Refazer ${erradas.length} erradas`}
                </button>
              )}
            </Erros>
          </div>
          <Ultimas ultimas={painel.ultimas} />
        </>
      )}

      {vista === "hoje" && estado !== "carregando" && (
        <p className={s.plano}>
          Estuda para uma prova ou faz faculdade? <Link className="at-texto" href="/plano">Montar meu plano (beta)</Link>
        </p>
      )}

      {vista === "hoje" && novas.length > 0 && (
        <section className={s.novas} aria-labelledby="titulo-novas">
          <h2 id="titulo-novas">{tituloNovas(novas)}</h2>
          <p className="at-apoio">
            {estado !== "pronto" ? "Três questões do banco para experimentar." : painel.certas < painel.total ? "Você ainda não respondeu estas. Começam pela área em que você mais erra." : "Você ainda não respondeu estas."}
          </p>
          <ul>
            {novas.map((q) => (
              <li key={q.id}>
                <div className="at-corte"><Enunciado texto={resumirEnunciado(q.enunciado)} /></div>
                <p className="at-apoio">{fonteDaQuestao(q)}</p>
                <Link className="at-texto" href={`/resolver?id=${q.id}`}>Resolver esta</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** A foto leva para onde se troca a foto. */
function MeuRosto({ nome, foto }: { nome: string; foto?: string | null }) {
  return (
    <Link href="/perfil#apelido-comunidade" aria-label="Trocar a foto ou o apelido" title="Trocar a foto ou o apelido">
      <CommentAvatar alias={nome} avatarUrl={foto} size="lg" decorativa />
    </Link>
  );
}

function Hoje({ painel, rota, nome }: { painel: DadosPainel; rota: Ponto[]; nome: string }) {
  const paraRever = painel.pontos.filter((p) => p.volta <= 0);
  const frases = rota.length
    ? [`${paraRever.length > rota.length ? `Comece pelas ${rota.length} que esperam há mais tempo: cerca` : "Cerca"} de ${minutosPrevistos(rota, painel.tempoMedio)} min no seu ritmo.`]
    : [proximaVolta(painel.pontos), "Enquanto isso, abra uma questão nova."];

  return (
    <div>
      <h1>{rota.length === 0 ? "Nada para rever hoje" : paraRever.length === 1 ? "1 questão para rever hoje" : `${paraRever.length} questões para rever hoje`}</h1>
      <p><b>{nome}</b>, {frases.join(" ").replace(/^./, (c) => c.toLowerCase())}</p>
    </div>
  );
}

/** Como o aluno está indo, à vista assim que ele entra. O detalhe fica em Desempenho. */
function Numeros({ painel }: { painel: DadosPainel }) {
  const { total, certas, tempoMedio, sequencia, areas } = painel;
  if (total === 0) return null;
  const fraca = areaMaisFraca(areas);
  return (
    <section className={s.numeros} aria-labelledby="titulo-numeros">
      <h2 id="titulo-numeros" className="sr-only">Seus números</h2>
      <ul>
        <li><b>{Math.round((certas / total) * 100)}%</b> de acerto em {total} {total === 1 ? "resposta" : "respostas"}</li>
        {tempoMedio ? <li><b>{tempoPorExtenso(tempoMedio)}</b> por questão, em média</li> : null}
        <li><b>{sequencia} {sequencia === 1 ? "dia" : "dias"}</b> de estudo em sequência</li>
        {fraca && <li><b>{fraca.taxa}%</b> em {fraca.area}, onde você mais erra</li>}
      </ul>
    </section>
  );
}

function Fila({ rota }: { rota: Ponto[] }) {
  const resto = rota.length - FILA_VISIVEL;
  return (
    <section className={s.bloco}>
      <h2>Na revisão de hoje</h2>
      <ol className={s.respostas}>
        {rota.slice(0, FILA_VISIVEL).map((p) => (
          <li key={p.id}>
            <Link href={`/resolver?id=${p.id}`}>
              <span className="at-apoio">{p.area}</span>
              <span className={s.linha}><Enunciado texto={p.resumo} linha /></span>
              <span className={s.espera}>{quandoVolta(p.volta)}</span>
            </Link>
          </li>
        ))}
      </ol>
      {resto > 0 && <p className={s.resto}>E mais {resto}.</p>}
    </section>
  );
}

function Resumo({ painel }: { painel: DadosPainel }) {
  const { total, certas, tempoMedio } = painel;
  if (total === 0) return <div><h1>Seu desempenho</h1><p>Aparece aqui depois da primeira resposta.</p></div>;
  return (
    <div>
      <h1>Você acerta {Math.round((certas / total) * 100)}%</h1>
      <p>
        {certas} de {total} {total === 1 ? "resposta" : "respostas"}
        {tempoMedio ? `, ${tempoPorExtenso(tempoMedio)} por questão em média` : ""}.
      </p>
    </div>
  );
}

function PorArea({ areas }: { areas: DadosPainel["areas"] }) {
  const comResposta = areas.filter((a) => a.respostas > 0).sort((a, b) => a.certas / a.respostas - b.certas / b.respostas);
  const semResposta = areas.filter((a) => a.respostas === 0).map((a) => a.area);
  return (
    <section>
      <h2>Acerto por área</h2>
      <p className="at-apoio">A que mais precisa de treino vem primeiro.</p>
      {comResposta.map((a) => {
        const taxa = Math.round((a.certas / a.respostas) * 100);
        return (
          <div key={a.area} className={s.barra}>
            <span>{a.area}</span>
            <span><b>{taxa}%</b> <span className="at-apoio">{a.certas} de {a.respostas}</span></span>
            <i data-trilho><i style={{ width: `${taxa}%` }} /></i>
          </div>
        );
      })}
      {semResposta.length > 0 && <p className={s.nota}>Ainda sem resposta: {lista(semResposta)}.</p>}
    </section>
  );
}

function Erros({ erros, children }: { erros: DadosPainel["erros"]; children: React.ReactNode }) {
  const barras = ([["Conceito", erros.conceito], ["Conta e sinal", erros.conta], ["Leitura do enunciado", erros.leitura]] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const maior = barras[0]?.[1] ?? 1;

  return (
    <section className={s.erros}>
      <h2>Onde seus erros nascem</h2>
      {barras.length === 0 ? <p className="at-apoio">Nenhum erro até agora.</p> : (
        <>
          <p className="at-apoio">Estimativa pela resolução que você enviou ou pelo tempo que levou.</p>
          {barras.map(([nome, n]) => (
            <div key={nome} className={s.barra}>
              <span>{nome}</span>
              <b>{n}</b>
              <i style={{ width: `${(n / maior) * 100}%` }} aria-hidden="true" />
            </div>
          ))}
        </>
      )}
      {children}
    </section>
  );
}

function Ultimas({ ultimas }: { ultimas: DadosPainel["ultimas"] }) {
  if (ultimas.length === 0) return null;
  return (
    <section className={s.bloco}>
      <h2>Suas últimas respostas</h2>
      <ol className={s.respostas}>
        {ultimas.map((r, i) => (
          <li key={i}>
            <Link href={`/resolver?id=${r.id}`}>
              <span className="at-apoio">{maiuscula(haQuanto(r.ha))}</span>
              <span className={s.linha}><Enunciado texto={r.resumo} linha /></span>
              <span className={s.resultado}><i className="at-bola" data-errada={!r.certa || undefined} />{r.certa ? "Certa" : "Errada"}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function tituloNovas(novas: Candidata[]): string {
  return `Novas de ${lista([...new Set(novas.map((q) => areaDaMateria(q.materia, q.topico)))])}`;
}
