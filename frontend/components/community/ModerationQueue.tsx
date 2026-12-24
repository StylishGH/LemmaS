"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AbasAdmin } from '@/components/atlas/AbasAdmin';
import s from '@/components/atlas/admin.module.css';
import { communityRequest, REPORT_REASONS, writeCommunity, type CommunityComment } from '@/lib/community';
import { CommentText } from './CommentText';

type ModerationPage = { items: (CommunityComment & { reports: { reason: keyof typeof REPORT_REASONS; createdAt: string }[] })[]; hasMore: boolean };

const ESTADO = { visible: 'Visível para todos', hidden: 'Escondido', removed: 'Apagado por quem escreveu' };

export default function ModerationQueue() {
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<ModerationPage | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    communityRequest<ModerationPage>(`/api/admin/comments?page=${page}`, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Não deu para carregar a fila.');
      });
    return () => controller.abort();
  }, [page, revision]);

  async function act(comment: CommunityComment, action: string) {
    setPending(true);
    setError('');
    try {
      await writeCommunity({ action, questionId: comment.questionId, commentId: comment.id });
      setRevision((value) => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não deu para concluir.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AbasAdmin atual="comentarios" />
      <h1 className="at-titulo mt-7">Moderar comentários</h1>
      <p className="at-apoio mt-2">O que foi denunciado e o que está escondido. Quem decide é você.</p>

      {error && (
        <p role="alert" className="at-aviso mt-6" data-erro>
          {error}{' '}
          <button type="button" className="underline underline-offset-4" onClick={() => setRevision(revision + 1)}>
            Tentar de novo
          </button>
        </p>
      )}
      {!data && !error && (
        <p role="status" className="at-apoio mt-8">
          Buscando a fila…
        </p>
      )}

      {data && (
        <div className={s.fila}>
          {data.items.length === 0 && <p className="at-aviso">{page === 0 ? 'Nada para revisar.' : 'Esta página da fila está vazia.'}</p>}
          {data.items.map((comment) => (
            <article key={comment.id}>
              <header>
                <span>
                  <b className="font-semibold">{comment.alias}</b>
                  {comment.parentId && ' respondeu a outro comentário'}
                </span>
                <Link href={`/resolver?id=${comment.questionId}`} className="underline underline-offset-4">
                  Questão {comment.questionId}
                </Link>
              </header>
              <blockquote>
                <CommentText text={comment.body || 'O texto foi apagado por quem escreveu.'} />
              </blockquote>
              <p className="at-apoio">
                {ESTADO[comment.status]}
                {comment.spoiler && ', marcado como quem conta a resposta'}
              </p>
              {comment.reports.length > 0 && (
                <ul>
                  {comment.reports.map((report, index) => (
                    <li key={index}>
                      Denúncia: {REPORT_REASONS[report.reason]}, {new Date(report.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                    </li>
                  ))}
                </ul>
              )}
              <div className={s.acoes}>
                {comment.status !== 'removed' && (
                  <button type="button" disabled={pending} className="at-contorno at-curto" onClick={() => void act(comment, comment.status === 'hidden' ? 'restore' : 'hide')}>
                    {comment.status === 'hidden' ? 'Mostrar de novo' : 'Esconder comentário'}
                  </button>
                )}
                {comment.reports.length > 0 && (
                  <button type="button" disabled={pending} className="at-contorno at-curto" onClick={() => void act(comment, 'resolve')}>
                    Denúncia revisada
                  </button>
                )}
              </div>
            </article>
          ))}
          {(page > 0 || data.hasMore) && (
            <div className={s.paginas}>
              <button type="button" className="at-contorno at-curto" disabled={page === 0 || pending} onClick={() => setPage(page - 1)}>
                Anterior
              </button>
              <span>Página {page + 1}</span>
              <button type="button" className="at-contorno at-curto" disabled={!data.hasMore || pending} onClick={() => setPage(page + 1)}>
                Próxima
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
