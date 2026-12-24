"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Janela } from '@/components/atlas/Janela';
import { communityRequest, type CommunityPage } from '@/lib/community';
import { useUserProfile } from '@/lib/use-user';
import { CommentForm } from './CommentForm';
import { CommentThread } from './CommentThread';

export interface QuestionDiscussionProps {
  questionId: number;
  /** Logo depois da resposta: uma frase chama para a conversa. */
  convite?: 'acertou' | 'errou';
}

/** Comentários da questão, num painel lateral. */
export function QuestionDiscussion({ questionId, convite }: QuestionDiscussionProps) {
  const { profile } = useUserProfile();
  const [open, setOpen] = useState(false);
  const [sort, setSort] = useState<'popular' | 'recent'>('popular');
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<CommunityPage | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    communityRequest<CommunityPage>(
      `/api/community?questionId=${questionId}&sort=${sort}&page=${page}`,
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
          setError(err instanceof Error ? err.message : 'Não foi possível carregar os comentários.');
        }
      });
    return () => controller.abort();
  }, [questionId, sort, page, revision, profile.email, profile.emailVerificado]);

  const totalCount = data?.total ?? 0;
  const refresh = () => setRevision((value) => value + 1);

  const quantos = `${totalCount} ${totalCount === 1 ? 'comentário' : 'comentários'}`;

  return (
    <>
      {convite ? (
        <div className="mt-5 flex flex-wrap items-center gap-x-5 border-t border-linha pt-3">
          <p>{convite === 'acertou' ? 'Fez de um jeito mais curto? Conte para quem vem depois.' : 'Ficou com dúvida? Pergunte para quem já resolveu.'}</p>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="at-texto tabular-nums">
            {totalCount > 0 ? `Ver ${quantos}` : 'Comentar'}
          </button>
        </div>
      ) : (
        <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="at-texto tabular-nums">
          {totalCount > 0 ? quantos : 'Comentar'}
        </button>
      )}

      {open && (
        <Janela titulo="Comentários" lateral largura={520} aoFechar={() => setOpen(false)}>
          <p className="at-apoio">
            Questão #{questionId}
            {data?.isAdmin && (
              <>
                {'. '}
                <Link href="/admin/comments" className="underline underline-offset-4">
                  Moderar comentários
                </Link>
              </>
            )}
          </p>

          <div className="mt-6 grid gap-6">
            {data?.canPost ? (
              <CommentForm
                questionId={questionId}
                alias={data.alias}
                avatarUrl={profile.fotoUrl}
                onPublished={() => {
                  setPage(0);
                  setSort('recent');
                  refresh();
                }}
              />
            ) : data && profile.isGuest ? (
              <p className="at-aviso">
                <Link
                  className="underline underline-offset-4"
                  href={`/login?tab=signin&redirectTo=${encodeURIComponent(`/resolver?id=${questionId}`)}`}
                >
                  Entre na sua conta
                </Link>{' '}
                para comentar, curtir ou denunciar. Ler é livre.
              </p>
            ) : data ? (
              <p className="at-aviso">Confirme o seu e-mail para comentar, curtir ou denunciar.</p>
            ) : null}

            {error ? (
              <p role="alert" className="at-aviso" data-erro>
                {error}{' '}
                <button type="button" className="underline underline-offset-4" onClick={refresh}>
                  Tentar de novo
                </button>
              </p>
            ) : !data ? (
              <p role="status" className="at-apoio">
                Buscando os comentários…
              </p>
            ) : data.items.length === 0 ? (
              <p>Ninguém comentou ainda. Deixe uma dúvida, um atalho ou outro jeito de resolver.</p>
            ) : (
              <div>
                {totalCount > 1 && (
                  <label className="at-frase">
                    Primeiro os{' '}
                    <select
                      value={sort}
                      onChange={(event) => {
                        setPage(0);
                        setSort(event.target.value as 'popular' | 'recent');
                      }}
                    >
                      <option value="popular">mais curtidos</option>
                      <option value="recent">mais recentes</option>
                    </select>
                  </label>
                )}
                <div aria-live="polite">
                  {data.items.map((comment) => (
                    <CommentThread
                      key={comment.id}
                      comment={comment}
                      canPost={Boolean(data.canPost)}
                      alias={data.alias}
                      currentUserAvatar={profile.fotoUrl}
                      revision={revision}
                      onChanged={refresh}
                    />
                  ))}
                </div>
              </div>
            )}

            {data && (page > 0 || data.hasMore) && (
              <div className="flex items-center justify-between gap-3 border-t border-linha pt-2">
                <button type="button" className="at-texto disabled:opacity-40" disabled={page === 0} onClick={() => setPage(page - 1)}>
                  Anteriores
                </button>
                <span className="at-apoio">Página {page + 1}</span>
                <button type="button" className="at-texto disabled:opacity-40" disabled={!data.hasMore} onClick={() => setPage(page + 1)}>
                  Mais comentários
                </button>
              </div>
            )}
          </div>
        </Janela>
      )}
    </>
  );
}

export default QuestionDiscussion;
