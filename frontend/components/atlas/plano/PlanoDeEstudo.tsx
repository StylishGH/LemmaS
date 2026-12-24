"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  CHAVE_PLANO,
  GRADE_UFF,
  NOMES_DAS_PROVAS,
  comecePor,
  lerEscolha,
  proximas,
  type Assunto,
  type CadeiraNoPlano,
  type Escolha,
  type PlanoEdital,
} from "@/lib/planos";
import s from "./plano.module.css";

interface Props {
  planos: { grade: CadeiraNoPlano[]; provas: PlanoEdital[] } | null;
}

type Praticar = (assunto: Assunto, de: string) => void;

const questoes = (n: number) => (n === 1 ? "1 questão" : `${n.toLocaleString("pt-BR")} questões`);
const periodoDe = (c: CadeiraNoPlano) => (c.periodo ? `${c.periodo}º período` : "Optativas");
const totalDe = (c: CadeiraNoPlano) => [...c.cederj, ...c.outras].reduce((n, a) => n + a.ids.length, 0);

export function PlanoDeEstudo({ planos }: Props) {
  const router = useRouter();
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [respondidas, setRespondidas] = useState<Set<number>>(new Set());

  useEffect(() => {
    // A escolha mora no navegador, então só dá para ler depois que a página abriu
    const guardada = lerEscolha(localStorage.getItem(CHAVE_PLANO));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (guardada) setEscolha(guardada);
    const controle = new AbortController();
    fetch("/api/dashboard/metrics", { cache: "no-store", signal: controle.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.pontos && setRespondidas(new Set([...d.pontos.map((p: { id: number }) => p.id), ...(d.respondidas ?? [])])))
      .catch(() => {}); // Sem isto o plano funciona igual, só não pula o que já foi feito
    return () => controle.abort();
  }, []);

  const escolher = (nova: Escolha) => {
    setEscolha(nova);
    try {
      localStorage.setItem(CHAVE_PLANO, JSON.stringify(nova));
    } catch {
      // Navegador sem espaço: vale até a pessoa sair da página
    }
  };

  // Trocar uma parte da escolha não apaga as outras
  const mudar = (parte: Partial<Escolha>) => escolher({ tipo: "edital", cadeiras: [], prova: NOMES_DAS_PROVAS[0], ...escolha, ...parte });

  const praticar: Praticar = (assunto, de) => {
    const ids = proximas(assunto.ids, respondidas);
    sessionStorage.setItem(
      "lemmas_active_treino",
      JSON.stringify({ modo: "treino", inicio: Date.now(), ids, nome: `${de}: ${assunto.nome}`, totalQuestoes: ids.length, manterOrdem: true }),
    );
    router.push(`/resolver?session=treino&total=${ids.length}`);
  };

  if (!planos) {
    return (
      <div className={s.pagina} role="alert">
        <h1>Não deu para abrir o plano</h1>
        <p className={s.abertura}>O banco de questões não respondeu. Tente de novo em alguns minutos.</p>
      </div>
    );
  }

  const edital = planos.provas.find((p) => p.banca === escolha?.prova);

  return (
    <div className={s.pagina}>
      <h1>O que você está estudando?</h1>
      <p className={s.abertura}>Escolha a sua faculdade ou a sua prova. O plano mostra o que praticar em cada parte.</p>
      <p className={s.beta}>
        <b>O plano está em beta.</b> Ainda estamos ajustando a ligação entre os editais e as questões, então algum assunto pode aparecer no lugar errado. Se vir isso, escreva para <a href="mailto:ghmendes@id.uff.br">ghmendes@id.uff.br</a>.
      </p>

      <fieldset className={s.tipos}>
        <legend className="sr-only">Seu plano</legend>
        <label className="at-opcao">
          <input type="radio" name="tipo" checked={escolha?.tipo === "grade"} onChange={() => mudar({ tipo: "grade" })} />
          <span>Matemática na UFF, pelo CEDERJ</span>
        </label>
        <label className="at-opcao">
          <input type="radio" name="tipo" checked={escolha?.tipo === "edital"} onChange={() => mudar({ tipo: "edital" })} />
          <span>Uma prova: ENEM, vestibular ou militar</span>
        </label>
      </fieldset>

      {escolha?.tipo === "grade" && <Grade grade={planos.grade} marcadas={escolha.cadeiras} aoMarcar={(cadeiras) => mudar({ cadeiras })} respondidas={respondidas} praticar={praticar} />}
      {escolha?.tipo === "edital" && (
        <>
          <label className={`at-campo ${s.prova}`}>
            Qual prova?
            <select className="at-entrada" value={escolha.prova} onChange={(e) => mudar({ prova: e.target.value })}>
              {NOMES_DAS_PROVAS.map((nome) => (
                <option key={nome}>{nome}</option>
              ))}
            </select>
          </label>
          {edital && <Edital edital={edital} respondidas={respondidas} praticar={praticar} />}
        </>
      )}
    </div>
  );
}

function Comece({ assunto, titulo = `Comece por ${assunto.nome}`, motivo, de, praticar }: { assunto: Assunto; titulo?: string; motivo: string; de: string; praticar: Praticar }) {
  return (
    <section className={s.comece} aria-labelledby="comece">
      <div>
        <h2 id="comece">{titulo}</h2>
        <p>{motivo}</p>
      </div>
      <button type="button" className="at-botao" onClick={() => praticar(assunto, de)}>
        Praticar agora
      </button>
    </section>
  );
}

/** `maior` liga a barra que compara os assuntos: só faz sentido no edital, onde o número é o que caiu na prova. */
function Linhas({ assuntos, maior, de, respondidas, praticar }: { assuntos: Assunto[]; maior?: number; de: string; respondidas: Set<number>; praticar: Praticar }) {
  return (
    <ul className={s.linhas}>
      {assuntos.map((a) => {
        const feitas = a.ids.filter((id) => respondidas.has(id)).length;
        return (
          <li key={a.nome}>
            <span>{a.nome}</span>
            <span className={s.quantas}>
              {a.ids.length ? questoes(a.ids.length) : "Ainda sem questões"}
              {feitas > 0 && `, ${feitas} já ${feitas === 1 ? "feita" : "feitas"}`}
            </span>
            {a.ids.length > 0 && (
              <button type="button" className="at-texto" aria-label={`Praticar ${a.nome}`} onClick={() => praticar(a, de)}>
                Praticar
              </button>
            )}
            {maior && <i className={s.barra} aria-hidden="true" style={{ width: `${(a.ids.length / maior) * 100}%` }} />}
          </li>
        );
      })}
    </ul>
  );
}

function Edital({ edital, respondidas, praticar }: { edital: PlanoEdital; respondidas: Set<number>; praticar: Praticar }) {
  const { banca, documento, blocos, total, sobra } = edital;
  const todos = blocos.flatMap((b) => b.assuntos);
  const maior = Math.max(1, ...todos.map((a) => a.ids.length));
  const [de, ate] = edital.anos ?? [];

  if (!documento) {
    // Sem assunto no banco: começa pela prova mais nova que ainda tem questão por fazer
    const ano = todos.find((a) => a.ids.some((id) => !respondidas.has(id)));
    return (
      <>
        {ano && <Comece assunto={ano} titulo={ano.nome.replace("Prova", "Comece pela prova")} de={banca} praticar={praticar} motivo="É a mais nova que você ainda tem para praticar aqui. Cada sessão traz até 10 questões." />}
        <p className={s.nota}>As questões desta prova ainda não estão separadas por assunto no nosso banco. Por enquanto, o plano é por ano de prova.</p>
        <div className={s.blocos}>
          <section>
            <h2>Provas anteriores</h2>
            <Linhas assuntos={todos} de={banca} respondidas={respondidas} praticar={praticar} />
          </section>
        </div>
      </>
    );
  }

  const primeiro = comecePor(todos, respondidas);
  return (
    <>
      {primeiro && (
        <Comece assunto={primeiro} de={banca} praticar={praticar} motivo={`É o assunto com mais questões entre os que você ainda tem para praticar: ${primeiro.ids.length} das ${total} que temos, de ${de} a ${ate}.`} />
      )}
      <p className={s.nota}>Primeiro vem o que mais aparece nas {total} questões que temos, de {de} a {ate}. Isso mostra o passado: a próxima prova pode mudar.</p>
      <div className={s.blocos}>
        {blocos.map((b) => (
          <section key={b.nome}>
            <h2>{b.nome}</h2>
            <Linhas assuntos={b.assuntos} maior={maior} de={banca} respondidas={respondidas} praticar={praticar} />
          </section>
        ))}
      </div>
      <p className={s.fonte}>
        Fonte: {documento}. Agrupamos os itens do edital por matéria. Quando sair o próximo, confira se o conteúdo mudou.
        {sobra.length > 0 && ` ${questoes(sobra.length)} do banco ${sobra.length === 1 ? "ficou" : "ficaram"} fora: o assunto não está nesse edital ou ainda não foi separado.`}
      </p>
    </>
  );
}

function Grade({ grade, marcadas, aoMarcar, respondidas, praticar }: { grade: CadeiraNoPlano[]; marcadas: string[]; aoMarcar: (c: string[]) => void; respondidas: Set<number>; praticar: Praticar }) {
  const periodos = useMemo(() => {
    const mapa = new Map<string, CadeiraNoPlano[]>();
    for (const c of grade) mapa.set(periodoDe(c), [...(mapa.get(periodoDe(c)) ?? []), c]);
    return [...mapa];
  }, [grade]);
  // Quem volta com as matérias já marcadas vê logo o plano
  const [aberta, setAberta] = useState(marcadas.length === 0);
  const minhas = grade.filter((c) => marcadas.includes(c.codigo));
  // Questão do próprio CEDERJ vem antes das de outras provas
  const doCurso = comecePor(minhas.flatMap((c) => c.cederj), respondidas);
  const primeiro = doCurso ?? comecePor(minhas.flatMap((c) => c.outras), respondidas);
  const dona = primeiro && minhas.find((c) => c.cederj.includes(primeiro) || c.outras.includes(primeiro));

  return (
    <>
      <details className={s.cadeiras} open={aberta} onToggle={(e) => setAberta(e.currentTarget.open)}>
        <summary>
          <b>Quais matérias você faz agora?</b>
          <span className="at-apoio">{minhas.length === 0 ? "Marque uma ou mais" : minhas.length === 1 ? "1 marcada" : `${minhas.length} marcadas`}</span>
        </summary>
        <div>
          {periodos.map(([periodo, cadeiras]) => (
            <section key={periodo}>
              <h3>{periodo}</h3>
              {cadeiras.map((c) => (
                <label key={c.codigo} className="at-opcao">
                  <input
                    type="checkbox"
                    checked={marcadas.includes(c.codigo)}
                    onChange={() => aoMarcar(marcadas.includes(c.codigo) ? marcadas.filter((x) => x !== c.codigo) : [...marcadas, c.codigo])}
                  />
                  <span>{c.nome}</span>
                </label>
              ))}
            </section>
          ))}
        </div>
      </details>

      {primeiro && dona && (
        <Comece
          assunto={primeiro}
          de={dona.nome}
          praticar={praticar}
          motivo={`É a parte de ${dona.nome} com mais questões para praticar: ${questoes(primeiro.ids.length)} ${doCurso ? "do CEDERJ" : "de concurso e vestibular"}.`}
        />
      )}

      <div className={s.blocos}>
        {minhas.map((c) => {
          const comuns = { de: c.nome, respondidas, praticar };
          return (
            <section key={c.codigo}>
              <h2>{c.nome}</h2>
              {totalDe(c) === 0 && (
                <p className="at-apoio">
                  Ainda não temos questões desta matéria. <Link className="at-texto" href="/lemas">Ver os lemas</Link>
                </p>
              )}
              {c.cederj.length > 0 && (
                <>
                  <h3>Questões do CEDERJ</h3>
                  <Linhas assuntos={c.cederj} {...comuns} />
                </>
              )}
              {c.outras.length > 0 && (
                <>
                  <h3>De concurso e vestibular</h3>
                  <Linhas assuntos={c.outras} {...comuns} />
                </>
              )}
            </section>
          );
        })}
      </div>

      <p className={s.fonte}>
        Fonte da grade:{" "}
        <a href={GRADE_UFF.endereco} target="_blank" rel="noopener noreferrer">
          {GRADE_UFF.documento}
        </a>
        . Mostramos só as matérias de matemática. A grade não traz a ementa, então os assuntos são os das questões que temos.
      </p>
    </>
  );
}
