"use client";

import { useId, useState } from 'react';
import Link from 'next/link';
import { writeCommunity } from '@/lib/community';
import { CommentAvatar } from './CommentAvatar';

export function CommentForm({
  questionId,
  parentId,
  alias,
  avatarUrl,
  onPublished,
  onCancel,
}: {
  questionId: number;
  parentId?: string;
  alias: string | null;
  avatarUrl?: string | null;
  onPublished: () => void;
  onCancel?: () => void;
}) {
  const id = useId();
  const [body, setBody] = useState('');
  const [spoiler, setSpoiler] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!alias) return;
        setPending(true);
        setError('');
        try {
          await writeCommunity({ action: 'post', questionId, parentId, body, spoiler, alias });
          setBody('');
          setSpoiler(false);
          onPublished();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Não foi possível publicar.');
        } finally {
          setPending(false);
        }
      }}
    >
      {alias ? (
        <p className="flex items-center gap-3">
          <CommentAvatar alias={alias} avatarUrl={avatarUrl} size="sm" />
          <span className="min-w-0 truncate">
            Comentando como <b>{alias}</b>
          </span>
        </p>
      ) : (
        <p className="at-aviso">
          <Link href="/perfil#apelido-comunidade" className="underline underline-offset-4">
            Escolha o seu apelido no perfil
          </Link>{' '}
          para comentar.
        </p>
      )}

      <label htmlFor={`${id}-body`} className="at-campo">
        {parentId ? 'Sua resposta' : 'Seu comentário'}
        <textarea
          id={`${id}-body`}
          className="at-entrada"
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={2000}
          required
          disabled={pending}
          placeholder="Dúvida, atalho ou outro jeito de resolver"
        />
      </label>
      <p className="at-apoio flex flex-wrap justify-between gap-x-4 tabular-nums">
        <span>Fórmulas entre cifrões: $x^2$</span>
        <span>{Array.from(body).length} de 2.000</span>
      </p>

      <label className="at-opcao">
        <input type="checkbox" checked={spoiler} disabled={pending} onChange={(e) => setSpoiler(e.target.checked)} />
        Conta a resposta (fica escondido até a pessoa pedir)
      </label>

      {error && (
        <p role="alert" className="at-aviso" data-erro>
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button disabled={pending || !alias || !body.trim()} className="at-contorno">
          {pending ? 'Publicando…' : parentId ? 'Responder' : 'Publicar'}
        </button>
        {onCancel && (
          <button type="button" disabled={pending} onClick={onCancel} className="at-texto">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
