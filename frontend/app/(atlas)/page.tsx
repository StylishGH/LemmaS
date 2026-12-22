"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Enunciado } from "@/components/atlas/Enunciado";
import { MapaRevisoes } from "@/components/atlas/MapaRevisoes";
import s from "@/components/atlas/painel.module.css";
import {
  MAX_REVISAO,
  PAINEL_VAZIO,
  areaDaMateria,
  escolherNovas,
  fonteDaQuestao,
  haQuanto,
  minutosPrevistos,
  rotaDeHoje,
  tempoPorExtenso,
  type DadosPainel,
  type Ponto,
} from "@/lib/painel";
import { obterFiltrosApiPerfil } from "@/lib/pedagogical-engine";
import { resumirEnunciado } from "@/lib/resumo-enunciado";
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

export default function PainelPage() {
  const router = useRouter();
  const { profile, loading: carregandoConta } = useUserProfile();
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
      JSON.stringify({ modo: "treino", ids, nome, totalQuestoes: ids.length, manterOrdem: true }),
    );
    router.push(`/resolver?session=treino&total=${ids.length}`);
  };

  const estado = falhou ? "falha" : !dados ? "carregando" : !dados.autenticado ? "visitante" : dados.total === 0 && dados.pontos.length === 0 ? "nova" : "pronto";

  return (
    <div className={s.pagina} aria-busy={estado === "carregando"}>
      <section className={s.topo}>
        {estado === "carregando" && <div><h1>Abrindo seu mapa</h1><p>Buscando suas respostas.</p></div>}

        {estado === "falha" && (
          <>
            <div role="alert">
              <h1>Não deu para abrir seu mapa</h1>
              <p>Suas respostas continuam guardadas. Tente de novo em alguns segundos.</p>
            </div>
            <div className={s.acoes}>
              <button type="button" className="at-botao" onClick={() => { setFalhou(false); setDados(null); setTentativa(tentativa + 1); }}>Tentar de novo</button>
            </div>
          </>
        )}

        {estado === "visitante" && (
          <>
            <div>
              <h1>Seu mapa começa com uma questão</h1>
              <p>Com uma conta, cada questão que você resolve vira um ponto aqui e volta no dia certo de rever.</p>
            </div>
            <div className={s.acoes}>
              <Link className="at-botao" href="/login?tab=signup">Criar conta</Link>
              <Link className="at-texto" href="/login">Já tenho conta</Link>
            </div>
          </>
        )}

        {estado === "nova" && (
          <>
            <div>
              <h1>Seu mapa começa com uma questão</h1>
              <p>Resolva a primeira. Ela vira um ponto aqui e volta no dia certo de rever.</p>
            </div>
            <div className={s.acoes}>
              <Link className="at-botao" href={novas[0] ? `/resolver?id=${novas[0].id}` : "/questoes"}>Resolver a primeira</Link>
            </div>
          </>
        )}

        {estado === "pronto" && (
          <>
            <Hoje painel={painel} rota={rota} />
            <div className={s.acoes}>
              {rota.length > 0
                ? <button type="button" className="at-botao" onClick={() => treinar(rota, "Revisão de hoje")}>Começar a revisão</button>
                : <Link className="at-botao" href="/questoes">Escolher uma questão</Link>}
            </div>
          </>
        )}
      </section>

      {estado !== "falha" && (
        <MapaRevisoes
          dados={painel}
          rota={rota}
          aviso={estado === "carregando" ? "Carregando os pontos." : "Os pontos aparecem conforme você resolve."}
        />
      )}

      {estado === "pronto" && (
        <div className={s.duas}>
          <Erros erros={painel.erros}>
            {erradas.length > 0 && (
              <button type="button" className="at-contorno" onClick={() => treinar(erradas, "Refazer erradas")}>
                {erradas.length === 1 ? "Refazer a errada" : `Refazer ${erradas.length} erradas`}
              </button>
            )}
          </Erros>
          <Ultimas painel={painel} />
        </div>
      )}

      {novas.length > 0 && (
        <section className={s.novas} aria-labelledby="titulo-novas">
          <h2 id="titulo-novas">{tituloNovas(novas)}</h2>
          <ul>
            {novas.map((q) => (
              <li key={q.id}>
                <div className="at-corte"><Enunciado texto={resumirEnunciado(q.enunciado)} /></div>
                <p className="at-apoio">{fonteDaQuestao(q)}. {acertoNaArea(q, painel)}</p>
                <Link className="at-texto" href={`/resolver?id=${q.id}`}>Resolver esta</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Hoje({ painel, rota }: { painel: DadosPainel; rota: Ponto[] }) {
  const paraRever = painel.pontos.filter((p) => p.volta <= 0);
  const espera = Math.max(0, ...paraRever.map((p) => -p.volta));
  const frases = rota.length
    ? [
        `${paraRever.length > rota.length ? `Comece pelas ${rota.length} que esperam há mais tempo: cerca` : "Cerca"} de ${minutosPrevistos(rota, painel.tempoMedio)} min no seu ritmo.`,
        espera > 0 && `A mais antiga espera há ${espera} ${espera === 1 ? "dia" : "dias"}.`,
      ]
    : ["Aproveite para abrir um ponto novo no mapa."];
  if (painel.sequencia > 1) frases.push(`Você está há ${painel.sequencia} dias seguidos estudando.`);

  return (
    <div>
      <h1>{rota.length === 0 ? "Nada para rever hoje" : paraRever.length === 1 ? "1 questão para rever hoje" : `${paraRever.length} questões para rever hoje`}</h1>
      <p>{frases.filter(Boolean).join(" ")}</p>
    </div>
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
          {barras.map(([nome, n]) => (
            <div key={nome} className={s.barra}>
              <span>{nome}</span>
              <b>{n}</b>
              <i style={{ width: `${(n / maior) * 100}%` }} aria-hidden="true" />
            </div>
          ))}
          <p className={s.nota}>É uma estimativa, feita pela resolução que você enviou ou pelo tempo que levou.</p>
        </>
      )}
      {children}
    </section>
  );
}

function Ultimas({ painel }: { painel: DadosPainel }) {
  const { total, certas, tempoMedio, ultimas } = painel;
  return (
    <section>
      <h2>Suas últimas respostas</h2>
      {total > 0 && (
        <p className="at-apoio">
          {total} {total === 1 ? "resposta" : "respostas"} no total, {Math.round((certas / total) * 100)}% certas
          {tempoMedio ? `, ${tempoPorExtenso(tempoMedio)} por questão em média` : ""}.
        </p>
      )}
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

function acertoNaArea(q: Candidata, painel: DadosPainel): string {
  const nome = areaDaMateria(q.materia, q.topico);
  const area = painel.areas.find((a) => a.area === nome);
  return area?.respostas ? `Em ${nome} você acerta ${Math.round((area.certas / area.respostas) * 100)}%.` : `Área: ${nome}.`;
}
