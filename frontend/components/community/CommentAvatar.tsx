"use client";

import { useState } from 'react';
import { getCommentInitials, sanitizeAvatarUrl } from '@/lib/community';

export interface CommentAvatarProps {
  alias: string;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  removed?: boolean;
  /** O nome já está escrito ao lado. */
  decorativa?: boolean;
}

const TAMANHOS = { xs: 'size-10 text-sm', sm: 'size-9 text-xs', md: 'size-11 text-sm', lg: 'size-16 text-lg' };

export function CommentAvatar({ alias, avatarUrl, size = 'md', removed = false, decorativa = false }: CommentAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeUrl = removed ? null : sanitizeAvatarUrl(avatarUrl);
  const sizeClass = TAMANHOS[size];

  if (safeUrl && failedUrl !== safeUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={safeUrl}
        alt={decorativa ? '' : `Foto de ${alias}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedUrl(safeUrl)}
        className={`${sizeClass} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} inline-flex shrink-0 select-none items-center justify-center rounded-full border-2 border-tinta font-semibold uppercase ${removed ? 'opacity-50' : ''}`}
    >
      {removed ? '?' : getCommentInitials(alias)}
    </span>
  );
}
