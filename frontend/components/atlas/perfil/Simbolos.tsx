"use client";

import { useState } from "react";
import { SIMBOLOS, desenharSimbolo } from "./desenhos";
import s from "./perfil.module.css";

/** O desenho da lista é a própria imagem que será guardada. */
export function Simbolos({ atual, ocupado, aoEscolher }: { atual?: string | null; ocupado: boolean; aoEscolher: (imagem: string) => void }) {
  const [prontos] = useState(() => SIMBOLOS.map((x) => ({ id: x.id, nome: x.nome, imagem: desenharSimbolo(x) })));

  return (
    <div role="group" aria-label="Símbolos prontos" className={s.simbolos}>
      {prontos.map(
        ({ id, nome, imagem }) =>
          imagem && (
            <button key={id} type="button" aria-label={nome} title={nome} aria-pressed={atual === imagem} disabled={ocupado} onClick={() => aoEscolher(imagem)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imagem} alt="" width={52} height={52} />
            </button>
          ),
      )}
    </div>
  );
}
