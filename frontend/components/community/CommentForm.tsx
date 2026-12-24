"use client";

import { useId, useState } from 'react';
import Link from 'next/link';
import { writeCommunity } from '@/lib/community';
import { guardarApelido } from '@/lib/use-apelido';
import { useUserProfile } from '@/lib/use-user';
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
  const { profile } = useUserProfile();
  const [novoApelido, setNovoApelido] = useState('');
  const apelido = alias ?? novoApelido.trim();
  const [body, setBody] = useState('');
  const [spoiler, setSpoiler] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError('');
        try {
          await writeCommunity({ action: 'post', questionId, parentId, body, spoiler, alias: apelido });
          if (!alias) guardarApelido(profile.email, apelido);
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
      {!alias && (
        <label htmlFor={`${id}-apelido`} className="at-campo">
          Escolha um apelido
          <input
            id={`${id}-apelido`}
            className="at-entrada"
            value={novoApelido}
            onChange={(e) => setNovoApelido(e.target.value)}
            minLength={3}
            maxLength={30}
            autoComplete="nickname"
            required
            disabled={pending}
            placeholder="Ex.: Aspirante_2027"
            aria-describedby={`${id}-publico`}
          />
        </label>
      )}
      <div className="flex items-center gap-3">
        <CommentAvatar alias={apelido || profile.nome} avatarUrl={avatarUrl} size="md" decorativa />
        <p id={`${id}-publico`} className="min-w-0">
          {alias && (
            <span className="block truncate">
              Comentando como <b>{alias}</b>
            </span>
          )}
          <span className="at-apoio">
            {avatarUrl ? 'Todo mundo vê esta foto e o seu apelido.' : 'Todo mundo vê o seu apelido.'}{' '}
            <Link href="/perfil#apelido-comunidade" target="_blank" className="underline underline-offset-4">
              {avatarUrl ? 'Trocar a foto' : 'Pôr foto ou símbolo'}
              <span className="sr-only"> (abre em outra aba)</span>
            </Link>
          </span>
        </p>
      </div>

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
        <button disabled={pending || Array.from(apelido).length < 3 || !body.trim()} className="at-contorno">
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
