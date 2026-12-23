"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

interface Props {
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
  largura?: number;
  /** Enquanto salva: Esc, clique fora e o X ficam sem efeito. */
  travada?: boolean;
  /** Encosta na direita e ocupa a altura toda. */
  lateral?: boolean;
}

/** Janela por cima da tela. O dialog nativo prende o foco, fecha no Esc e devolve o foco a quem abriu. */
export function Janela({ titulo, aoFechar, children, largura = 560, travada = false, lateral = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  // Antes da pintura: ao sair, o dialog precisa fechar ainda dentro da página para o foco voltar a quem abriu
  useLayoutEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="at-janela"
      aria-labelledby={id}
      data-lateral={lateral || undefined}
      style={{ maxWidth: lateral ? `min(${largura}px, 100%)` : `min(${largura}px, 100% - 32px)` }}
      onCancel={(e) => {
        e.preventDefault();
        if (!travada) aoFechar();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !travada) aoFechar();
      }}
    >
      <div className="at-janela-dentro">
        <div className="flex items-start justify-between gap-4">
          <h2 id={id}>{titulo}</h2>
          <button type="button" className="at-ic -mr-2 -mt-2" aria-label="Fechar" onClick={aoFechar} disabled={travada}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
