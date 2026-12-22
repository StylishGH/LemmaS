"use client";

import { useState } from 'react';
import { getCommentInitials, sanitizeAvatarUrl } from '@/lib/community';

export interface CommentAvatarProps {
  alias: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md';
  removed?: boolean;
}

export function CommentAvatar({ alias, avatarUrl, size = 'md', removed = false }: CommentAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeUrl = removed ? null : sanitizeAvatarUrl(avatarUrl);
  const sizeClass = size === 'sm' ? 'size-9 text-xs' : 'size-11 text-sm';

  if (safeUrl && failedUrl !== safeUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={safeUrl}
        alt={`Foto de ${alias}`}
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
