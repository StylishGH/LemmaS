"use client";

import { useEffect, useId, useState } from 'react';
import { communityRequest, REPORT_REASONS, writeCommunity, type CommunityComment, type CommunityPage } from '@/lib/community';
import { CommentAvatar } from './CommentAvatar';
import { CommentForm } from './CommentForm';
import { CommentText } from './CommentText';

export interface ThreadProps {
  comment: CommunityComment;
  canPost: boolean;
  alias: string | null;
  currentUserAvatar?: string | null;
  revision: number;
  onChanged: () => void;
}

const acao = 'at-texto disabled:opacity-40';

export function CommentThread({
  comment,
  canPost,
  alias,
  currentUserAvatar,
  revision,
  onChanged,
}: ThreadProps) {
  const [revealed, setRevealed] = useState(false);
  const [replying, setReplying] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [reason, setReason] = useState('spam');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const reportId = useId();
  const removed = comment.status === 'removed';
  const effectiveAvatar = removed ? null : (comment.avatarUrl ?? (comment.mine ? currentUserAvatar : null));

  async function act(action: string) {
    setPending(true);
    setNotice('');
    try {
      await writeCommunity({ action, questionId: comment.questionId, commentId: comment.id, reason });
      if (action === 'report') {
        setReporting(false);
        setNotice('Denúncia recebida para revisão humana.');
      } else {
        setRemoving(false);
        onChanged();
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Não foi possível concluir.');
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="border-t border-linha py-4">
      <div className="flex items-start gap-3">
        <CommentAvatar
          alias={comment.alias}
          avatarUrl={effectiveAvatar}
          size={comment.parentId ? 'sm' : 'md'}
          removed={removed}
        />

        <div className="min-w-0 flex-1">
          <header className="flex flex-wrap items-baseline gap-x-3">
            <b className="truncate">{comment.mine && !removed ? `${comment.alias} (você)` : comment.alias}</b>
            <time dateTime={comment.createdAt} className="at-apoio">
              {new Date(comment.createdAt).toLocaleString('pt-BR', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </time>
          </header>

          {removed ? (
            <p className="at-apoio">O autor removeu este comentário.</p>
          ) : comment.spoiler && !revealed ? (
            <button type="button" onClick={() => setRevealed(true)} className={acao}>
              Mostrar mesmo assim (conta a resposta)
            </button>
          ) : (
            <>
              <CommentText text={comment.body} />
              {comment.spoiler && (
                <button type="button" onClick={() => setRevealed(false)} className={acao}>
                  Esconder a resposta
                </button>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center gap-x-5">
            {!removed && (
              <button
                type="button"
                className={`${acao} tabular-nums aria-pressed:font-semibold aria-pressed:text-traco-texto`}
                aria-label={`${comment.liked ? 'Descurtir' : 'Curtir'} comentário de ${comment.alias}`}
                aria-pressed={comment.liked}
                disabled={!canPost || pending}
                onClick={() => void act(comment.liked ? 'unlike' : 'like')}
              >
                {comment.likes > 0 ? `${comment.likes} ${comment.likes === 1 ? 'curtida' : 'curtidas'}` : 'Curtir'}
              </button>
            )}
            {!comment.parentId && canPost && (
              <button type="button" className={acao} onClick={() => setReplying(!replying)} aria-expanded={replying}>
                Responder
              </button>
            )}
            {!comment.parentId && comment.replyCount > 0 && (
              <button type="button" className={acao} onClick={() => setShowReplies(!showReplies)} aria-expanded={showReplies}>
                {showReplies ? 'Esconder respostas' : `Ver ${comment.replyCount} ${comment.replyCount === 1 ? 'resposta' : 'respostas'}`}
              </button>
            )}
            {!removed && canPost && (
              <button type="button" className={acao} onClick={() => setReporting(!reporting)} aria-expanded={reporting}>
                Denunciar
              </button>
            )}
            {!removed && comment.mine && (
              <button type="button" className={acao} onClick={() => setRemoving(!removing)} aria-expanded={removing}>
                Remover
              </button>
            )}
          </div>

          {removing && (
            <div className="at-aviso my-2" data-erro>
              <p>Remover o seu comentário? As respostas continuam aqui.</p>
              <div className="flex flex-wrap gap-x-5">
                <button className={acao} disabled={pending} onClick={() => void act('remove')}>
                  Remover
                </button>
                <button className={acao} disabled={pending} onClick={() => setRemoving(false)}>
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {reporting && (
            <form
              className="my-2 grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void act('report');
              }}
            >
              <label htmlFor={reportId} className="at-campo">
                Qual é o problema?
                <select id={reportId} value={reason} onChange={(e) => setReason(e.target.value)} className="at-entrada">
                  {Object.entries(REPORT_REASONS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-x-5">
                <button disabled={pending} className="at-contorno at-curto">
                  Denunciar
                </button>
                <button type="button" className={acao} onClick={() => setReporting(false)}>
                  Cancelar
                </button>
              </div>
            </form>
          )}

          {notice && (
            <p role="status" className="at-aviso my-2">
              {notice}
            </p>
          )}

          {replying && (
            <CommentForm
              questionId={comment.questionId}
              parentId={comment.id}
              alias={alias}
              avatarUrl={currentUserAvatar}
              onCancel={() => setReplying(false)}
              onPublished={() => {
                setReplying(false);
                setShowReplies(true);
                onChanged();
              }}
            />
          )}

          {showReplies && (
            <Replies
              comment={comment}
              canPost={canPost}
              alias={alias}
              currentUserAvatar={currentUserAvatar}
              revision={revision}
              onChanged={onChanged}
            />
          )}
        </div>
      </div>
    </article>
  );
}

function Replies({ comment, canPost, alias, currentUserAvatar, revision, onChanged }: ThreadProps) {
  const [page, setPage] = useState(0);
  const [data, setData] = useState<CommunityPage | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    communityRequest<CommunityPage>(
      `/api/community?questionId=${comment.questionId}&parentId=${comment.id}&sort=recent&page=${page}`,
      { signal: controller.signal },
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setError('');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar respostas.');
        }
      });
    return () => controller.abort();
  }, [comment.id, comment.questionId, page, revision, retry]);

  return (
    <div className="mt-1 border-l-2 border-linha pl-4">
      {error ? (
        <p role="alert" className="at-aviso" data-erro>
          {error}{' '}
          <button type="button" className="underline underline-offset-4" onClick={() => setRetry(retry + 1)}>
            Tentar de novo
          </button>
        </p>
      ) : !data ? (
        <p role="status" className="at-apoio py-2">
          Buscando as respostas…
        </p>
      ) : (
        <>
          {data.items.map((reply) => (
            <CommentThread
              key={reply.id}
              comment={reply}
              canPost={canPost}
              alias={alias}
              currentUserAvatar={currentUserAvatar}
              revision={revision}
              onChanged={onChanged}
            />
          ))}
          {data.items.length === 0 && <p className="at-apoio py-2">Nenhuma resposta aqui.</p>}
          {(page > 0 || data.hasMore) && (
            <div className="flex gap-5">
              <button type="button" className={acao} disabled={page === 0} onClick={() => setPage(page - 1)}>
                Anteriores
              </button>
              <button type="button" className={acao} disabled={!data.hasMore} onClick={() => setPage(page + 1)}>
                Mais respostas
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
