"use client";

import { useState, type FormEvent } from "react";
import { Janela } from "@/components/atlas/Janela";
import { useUserProfile } from "@/lib/use-user";

export type FeedbackOrigem = "botao_flutuante" | "popup_primeiro_uso";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  origem: FeedbackOrigem;
}

export default function FeedbackModal({ isOpen, onClose, origem }: FeedbackModalProps) {
  const { profile } = useUserProfile();
  const [nota, setNota] = useState<number | null>(null);
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erroMsg, setErroMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEnviando(true);
    setErroMsg(null);

    const alunoId = profile.isGuest ? null : Number(profile.id);
    const validAlunoId = alunoId !== null && Number.isInteger(alunoId) ? alunoId : null;

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aluno_id: validAlunoId,
          tipo: "sugestao",
          comentario: comentario.trim() || null,
          metadados: {
            origem,
            ...(nota !== null ? { nota } : {}),
          },
        }),
      });

      const data: { error?: string } = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || "Não foi possível registrar seu feedback.");
      }

      setSucesso(true);
    } catch (error: unknown) {
      setErroMsg(error instanceof Error ? error.message : "Falha na conexão ao enviar o feedback.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Janela titulo="Como está sendo usar o LemmaS?" aoFechar={onClose} travada={enviando} largura={520}>
      {sucesso ? (
        <>
          <p className="my-6">Recebemos. Obrigado por contar.</p>
          <button type="button" onClick={onClose} className="at-botao">
            Fechar
          </button>
        </>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 grid gap-5">
          <fieldset>
            <legend className="mb-2 font-medium">De 1 a 5, que nota você dá?</legend>
            <div className="at-seg">
              {[1, 2, 3, 4, 5].map((valor) => (
                <button key={valor} type="button" aria-pressed={nota === valor} onClick={() => setNota(nota === valor ? null : valor)}>
                  {valor}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="at-campo">
            O que está bom, o que atrapalha?
            <textarea
              className="at-entrada"
              value={comentario}
              onChange={(event) => setComentario(event.target.value.slice(0, 500))}
              rows={4}
              maxLength={500}
              aria-describedby="feedback-conta"
            />
          </label>
          <p id="feedback-conta" className="-mt-3 text-right text-apoio tabular-nums">
            {comentario.length} de 500
          </p>

          {erroMsg && (
            <p role="alert" className="at-aviso" data-erro>
              {erroMsg}
            </p>
          )}

          <button type="submit" disabled={enviando || (nota === null && !comentario.trim())} className="at-botao">
            {enviando ? "Enviando" : "Enviar"}
          </button>
        </form>
      )}
    </Janela>
  );
}
