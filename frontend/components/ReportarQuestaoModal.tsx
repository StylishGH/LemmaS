"use client";

import { useState } from "react";
import { Janela } from "@/components/atlas/Janela";

export type MotivoReport =
  | "erro_digitacao"
  | "problema_imagem"
  | "gabarito_incorreto"
  | "enunciado_incompleto"
  | "outro";

interface ReportarQuestaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  questaoId: number | null;
  origem?: "questoes" | "resolver";
}

const MOTIVOS: { id: MotivoReport; label: string; desc: string }[] = [
  { id: "erro_digitacao", label: "Texto ou fórmula errada", desc: "Fórmula cortada, letra trocada ou formatação confusa." },
  { id: "problema_imagem", label: "Problema na figura", desc: "Não abre, está cortada ou não dá para ler." },
  { id: "gabarito_incorreto", label: "Gabarito não bate", desc: "A letra daqui é diferente da letra da prova." },
  { id: "enunciado_incompleto", label: "Falta um pedaço", desc: "Sumiu uma alternativa, um dado ou parte do texto." },
  { id: "outro", label: "Outra coisa", desc: "Conte o que você viu." },
];

export default function ReportarQuestaoModal({
  isOpen,
  onClose,
  questaoId,
  origem = "questoes",
}: ReportarQuestaoModalProps) {
  const [motivo, setMotivo] = useState<MotivoReport>("erro_digitacao");
  const [descricao, setDescricao] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erroMsg, setErroMsg] = useState<string | null>(null);

  if (!isOpen || !questaoId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErroMsg(null);

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questao_id: questaoId,
          tipo: "report_erro",
          comentario: `[${motivo.toUpperCase()}] ${descricao.trim() || "Sem descrição adicional."}`,
          metadados: {
            motivo,
            descricao: descricao.trim(),
            origem,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Erro ao registrar o relato.");
      }

      setSucesso(true);
      setTimeout(() => {
        setSucesso(false);
        setDescricao("");
        setMotivo("erro_digitacao");
        onClose();
      }, 1600);
    } catch (err: unknown) {
      setErroMsg(err instanceof Error ? err.message : "Falha na conexão ao enviar o relato.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Janela titulo="Avisar de um erro" aoFechar={onClose} travada={enviando}>
      {sucesso ? (
        <p className="py-8 text-lg" role="status">
          Recebemos seu aviso sobre a questão #{questaoId}. Obrigado.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-6 pt-3">
          <fieldset>
            <legend className="pb-3 text-apoio">O que está errado na questão #{questaoId}?</legend>
            {MOTIVOS.map((m) => (
              <label key={m.id} className="at-opcao">
                <input type="radio" name="motivo" checked={motivo === m.id} onChange={() => setMotivo(m.id)} />
                <span>
                  <b>{m.label}</b>
                  <span className="block text-apoio">{m.desc}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="at-campo">
            Detalhes, se quiser
            <textarea
              className="at-entrada"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value.slice(0, 500))}
              rows={3}
              placeholder="No terceiro parágrafo, o expoente deveria ser 2"
            />
            <span className="font-normal text-apoio tabular-nums">{descricao.length} de 500</span>
          </label>
          {erroMsg && (
            <p className="at-aviso" data-erro role="alert">
              {erroMsg}
            </p>
          )}
          <button type="submit" disabled={enviando} className="at-botao at-largo">
            {enviando ? "Enviando" : "Enviar aviso"}
          </button>
        </form>
      )}
    </Janela>
  );
}
