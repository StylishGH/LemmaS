"use client";

import { useState } from "react";

export function OcrReview({ transcription, pending, onConfirm }: {
  transcription: string; pending?: boolean; onConfirm: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState(transcription);
  return (
    <form
      className="grid gap-4 border-t-2 border-tinta pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) void onConfirm(text.trim());
      }}
    >
      <h3 className="text-lg font-semibold">Foi isto que você escreveu?</h3>
      <p>Um número ou sinal pode ter sido lido errado. Deixe o texto igual ao seu rascunho, sem corrigir a conta. Depois disso a resolução é conferida de novo, e nada é descontado enquanto você não confirmar.</p>
      <label className="at-campo">
        O que foi lido da sua letra
        <textarea className="at-entrada" value={text} onChange={(event) => setText(event.target.value)} maxLength={8000} rows={4} required disabled={pending} />
      </label>
      <button className="at-botao justify-self-start" disabled={pending || !text.trim()}>
        {pending ? "Conferindo de novo…" : "É isso, pode conferir"}
      </button>
    </form>
  );
}
