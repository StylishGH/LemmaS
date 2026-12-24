"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AbasAdmin } from "@/components/atlas/AbasAdmin";
import { Figura } from "@/components/atlas/Figura";
import s from "@/components/atlas/admin.module.css";
import { MathText } from "@/components/math/MathDisplay";
import { resumirEnunciado } from "@/lib/resumo-enunciado";
import { useUserProfile } from "@/lib/use-user";

interface QuestionWithFigure {
  id: number;
  topico: string;
  banca: string;
  ano?: number;
  enunciado: string;
  figura_path: string;
}

const FORMATOS = [
  { id: "todos", nome: "Todas" },
  { id: "svg", nome: "Desenho (SVG)" },
  { id: "raster", nome: "Foto (PNG, JPG)" },
] as const;

const ehSvg = (q: QuestionWithFigure) => q.figura_path?.toLowerCase().endsWith(".svg");

/** Conferência das figuras: dá para ver cada uma no dia e na noite, sem trocar o tema do site. */
export default function AuditoriaFigurasPage() {
  const { isAuthenticated, loading: userLoading } = useUserProfile();
  const [questoes, setQuestoes] = useState<QuestionWithFigure[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [formato, setFormato] = useState<(typeof FORMATOS)[number]["id"]>("todos");
  const [banca, setBanca] = useState("todas");
  const [fundo, setFundo] = useState<"site" | "dia" | "noite">("site");

  useEffect(() => {
    if (!isAuthenticated) return;
    fetch("/api/questions?tem_figura=true&limit=100")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => setQuestoes(data.questoes || []))
      .catch(() => setFalhou(true));
  }, [isAuthenticated]);

  if (!userLoading && !isAuthenticated) {
    return (
      <div className="at-pagina">
        <h1 className="at-titulo">Conferir figuras</h1>
        <p className="mt-3 mb-6">Esta área é de quem cuida do acervo. Entre na sua conta para abrir.</p>
        <Link href="/login?redirectTo=%2Fauditoria-figuras" className="at-botao">
          Entrar
        </Link>
      </div>
    );
  }

  const todas = questoes ?? [];
  const bancas = [...new Set(todas.map((q) => q.banca).filter(Boolean))].sort();
  const visiveis = todas.filter((q) => (formato === "todos" || ehSvg(q) === (formato === "svg")) && (banca === "todas" || q.banca === banca));

  return (
    <div className="at-pagina">
      <AbasAdmin atual="figuras" />
      <h1 className="at-titulo mt-7">Conferir figuras</h1>
      <p className="at-apoio mt-2 max-w-[65ch]">Veja se a figura abre, se está inteira e se dá para ler no claro e no escuro. Aqui entram as 100 primeiras do banco.</p>

      <div className={s.controles}>
        <div className="at-seg" role="group" aria-label="Formato">
          {FORMATOS.map((f) => (
            <button key={f.id} type="button" aria-pressed={formato === f.id} onClick={() => setFormato(f.id)}>
              {f.nome}
            </button>
          ))}
        </div>
        <label className="at-frase">
          Banca{" "}
          <select value={banca} onChange={(e) => setBanca(e.target.value)}>
            <option value="todas">Todas</option>
            {bancas.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label className="at-frase">
          Fundo{" "}
          <select value={fundo} onChange={(e) => setFundo(e.target.value as typeof fundo)}>
            <option value="site">Igual ao site</option>
            <option value="dia">Claro</option>
            <option value="noite">Escuro</option>
          </select>
        </label>
      </div>

      {falhou ? (
        <p role="alert" className="at-aviso mt-8" data-erro>
          Não deu para buscar as figuras. Recarregue a página.
        </p>
      ) : !questoes ? (
        <p role="status" className="at-apoio mt-8">
          Buscando as figuras…
        </p>
      ) : (
        <>
          <p role="status" className="mt-6 font-semibold">
            {visiveis.length} {visiveis.length === 1 ? "figura" : "figuras"}
          </p>
          <div className={s.figuras}>
            {visiveis.map((q) => (
              <article key={q.id}>
                <header>
                  <h2>
                    {q.banca} {q.ano}
                  </h2>
                  <Link href={`/resolver?id=${q.id}`} target="_blank" className="underline underline-offset-4">
                    Questão {q.id}
                  </Link>
                </header>
                <div className={`${s.quadro} ${fundo === "noite" ? "dark" : ""}`} data-fundo={fundo}>
                  <Figura caminho={q.figura_path} />
                </div>
                <div className={s.trecho}>
                  <MathText text={resumirEnunciado(q.enunciado)} />
                </div>
                <p className={s.caminho}>{q.figura_path}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
