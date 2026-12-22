"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AbasAdmin } from "@/components/atlas/AbasAdmin";
import s from "@/components/atlas/admin.module.css";

type OnlineStudent = {
  studentId: number;
  name: string;
  email: string;
  lastSeenAt: string;
  section: "resolver" | "questoes" | "other";
};

type RecentAttempt = {
  attemptId: number;
  studentName: string;
  studentEmail: string;
  questionId: number;
  subject: string;
  topic: string;
  correct: boolean;
  occurredAt: string;
};

type AnalyticsData = {
  onlineStudents: OnlineStudent[];
  summary: { attempts: number; activeStudents: number; correctAnswers: number };
  recentAttempts: RecentAttempt[];
  /** Visitas de quem aceitou a medição. null quando não deu para contar. */
  funnel: { landing: number; questoes: number; resolver: number } | null;
};

const PERIODOS = [
  { hours: 24, label: "24 horas" },
  { hours: 168, label: "7 dias" },
  { hours: 720, label: "30 dias" },
];

const ONDE = { resolver: "Resolvendo uma questão", questoes: "No banco de questões", other: "Em outra parte do site" };

const n = (v: number) => v.toLocaleString("pt-BR");
const quando = (v: string) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(v));

/** Esconde o e-mail para a tela poder virar print sem expor ninguém. */
const semEmail = (email: string, esconder: boolean) => {
  const [usuario, dominio] = (email || "").split("@");
  if (!esconder || !dominio) return email;
  const [nome, ...resto] = dominio.split(".");
  return `${usuario[0]}***@${nome[0]}***.${resto.join(".")}`;
};

export default function AdminAnalyticsDashboard() {
  const [hours, setHours] = useState(24);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [esconder, setEsconder] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/admin/analytics?hours=${hours}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Não deu para carregar a atividade.");
        setData(null);
        return;
      }
      setData(result);
      setError(null);
    } catch {
      setError("Sem conexão. Tente atualizar.");
      setData(null);
    }
  }, [hours]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(timer);
    };
  }, [refresh]);

  const { attempts = 0, activeStudents = 0, correctAnswers = 0 } = data?.summary ?? {};
  const visitas = data?.funnel
    ? [
        ["Página inicial", data.funnel.landing],
        ["Banco de questões", data.funnel.questoes],
        ["Tela de resolver", data.funnel.resolver],
      ] as const
    : [];
  const maior = Math.max(1, ...visitas.map(([, v]) => v));

  return (
    <>
      <AbasAdmin atual="atividade" />
      <h1 className="at-titulo mt-7">Atividade</h1>

      <div className={s.controles}>
        <div className="at-seg" role="group" aria-label="Período">
          {PERIODOS.map((p) => (
            <button key={p.hours} type="button" aria-pressed={hours === p.hours} onClick={() => setHours(p.hours)}>
              {p.label}
            </button>
          ))}
        </div>
        <label className="at-opcao">
          <input type="checkbox" checked={esconder} onChange={(e) => setEsconder(e.target.checked)} />
          Esconder e-mails
        </label>
        <button type="button" className="at-texto" onClick={() => void refresh()}>
          Atualizar
        </button>
      </div>

      {error && (
        <p role="alert" className="at-aviso mt-6" data-erro>
          {error}
        </p>
      )}
      {!data && !error && (
        <p role="status" className="at-apoio mt-8">
          Buscando a atividade…
        </p>
      )}

      {data && (
        <>
          <dl className={s.numeros}>
            <div>
              <dt>Alunos que responderam</dt>
              <dd>{n(activeStudents)}</dd>
            </div>
            <div>
              <dt>Respostas enviadas</dt>
              <dd>{n(attempts)}</dd>
            </div>
            <div>
              <dt>Acertos</dt>
              <dd>
                {n(correctAnswers)}
                {attempts > 0 && <small> {Math.round((correctAnswers / attempts) * 100)}%</small>}
              </dd>
            </div>
          </dl>

          <section className={s.secao}>
            <h2>Até onde as pessoas chegam</h2>
            {visitas.length > 0 ? (
              <>
                <dl className={s.barras}>
                  {visitas.map(([nome, v]) => (
                    <div key={nome}>
                      <dt>{nome}</dt>
                      <dd>
                        <i style={{ width: `${(v / maior) * 100}%` }} />
                        <b>{n(v)}</b>
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="at-apoio">Visitas de quem aceitou a medição. O número real é maior. Seção por seção da página inicial, veja no Google Analytics.</p>
              </>
            ) : (
              <p className="at-apoio">Não deu para contar as visitas agora.</p>
            )}
          </section>

          <div className={s.colunas}>
            <section className={s.secao}>
              <h2>No site agora</h2>
              {data.onlineStudents.length === 0 ? (
                <p className="at-apoio">Ninguém com a conta aberta nos últimos 2 minutos.</p>
              ) : (
                <ul className={s.lista}>
                  {data.onlineStudents.map((aluno) => (
                    <li key={aluno.studentId}>
                      <span>
                        <b>{aluno.name}</b>
                        <span className="at-apoio">{semEmail(aluno.email, esconder)}</span>
                        {ONDE[aluno.section] ?? ONDE.other}
                      </span>
                      <time dateTime={aluno.lastSeenAt}>{quando(aluno.lastSeenAt)}</time>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={s.secao}>
              <h2>Últimas respostas</h2>
              {data.recentAttempts.length === 0 ? (
                <p className="at-apoio">Nenhuma resposta neste período.</p>
              ) : (
                <ul className={s.lista}>
                  {data.recentAttempts.map((r) => (
                    <li key={r.attemptId}>
                      <i className="at-bola" data-errada={r.correct ? undefined : ""} aria-hidden="true" />
                      <span>
                        <b>
                          {r.studentName} {r.correct ? "acertou" : "errou"}
                        </b>
                        <span className="at-apoio">{semEmail(r.studentEmail, esconder)}</span>
                        <span>
                          <Link href={`/resolver?id=${r.questionId}`} className="underline underline-offset-4">
                            Questão {r.questionId}
                          </Link>
                          , {r.topic || r.subject}
                        </span>
                      </span>
                      <time dateTime={r.occurredAt}>{quando(r.occurredAt)}</time>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
