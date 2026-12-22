"use client";

import { useState } from "react";
import s from "@/components/atlas/entrada.module.css";
import { validarRequisitosSenha } from "@/lib/validation";

interface Props {
  valor: string;
  aoMudar: (senha: string) => void;
  /** Senha que está sendo criada: mostra os três requisitos e avisa o gerenciador de senhas. */
  nova?: boolean;
  rotulo?: string;
}

export function CampoSenha({ valor, aoMudar, nova = false, rotulo = "Senha" }: Props) {
  const [mostrar, setMostrar] = useState(false);
  const r = validarRequisitosSenha(valor);
  const requisitos: [boolean, string][] = [
    [r.minimoCaracteres, "8 caracteres ou mais"],
    [r.temNumero, "um número"],
    [r.temSimbolo, "um símbolo, como ! ou #"],
  ];

  return (
    <div className="at-campo">
      <div className="flex items-end justify-between gap-4">
        <label htmlFor="senha">{rotulo}</label>
        <button type="button" onClick={() => setMostrar(!mostrar)} className="at-texto -my-2" aria-pressed={mostrar}>
          {mostrar ? "Esconder" : "Mostrar"}
        </button>
      </div>
      <input
        id="senha"
        className="at-entrada"
        type={mostrar ? "text" : "password"}
        autoComplete={nova ? "new-password" : "current-password"}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        aria-describedby={nova ? "senha-requisitos" : undefined}
        required
      />
      {nova && (
        <ul id="senha-requisitos" className={s.requisitos}>
          {requisitos.map(([ok, texto]) => (
            <li key={texto} data-ok={ok || undefined}>
              {texto}
              {ok && <span className="sr-only">, feito</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
