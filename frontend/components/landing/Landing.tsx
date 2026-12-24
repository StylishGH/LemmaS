"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ApoieLemmas } from "@/components/atlas/ApoieLemmas";
import { LinksLegais } from "@/components/atlas/AvisoCookies";
import { BotaoNoite } from "@/components/atlas/BotaoNoite";
import { Marca } from "@/components/atlas/Marca";
import { medir, useEscolha } from "@/lib/consentimento";
import { PAINEL } from "@/lib/destino";
import { useUserProfile } from "@/lib/use-user";
import { Apoio } from "./Apoio";
import { BancoPorProva } from "./BancoPorProva";
import { Bussola } from "./Bussola";
import { IndiceLemas } from "./IndiceLemas";
import { MapaLemas } from "./MapaLemas";
import { QuemFaz } from "./QuemFaz";
import { Rotas } from "./Rotas";
import { abrirResumo, enderecoBanco, porMateria, type DadosVitrine, type InicioVitrine, type LemaVitrine } from "./dados";
import s from "./landing.module.css";

const VAZIO: LemaVitrine[] = [];

const DUVIDAS: { p: string; r: ReactNode }[] = [
  {
    p: "Estou começando do zero. Serve para mim?",
    r: (
      <>
        Serve. Comece pelas <Link href={enderecoBanco(undefined, "Matemática Básica")}>questões de Matemática Básica</Link> e peça uma dica quando travar. Errar faz parte:
        a questão volta depois para você tentar de novo.
      </>
    ),
  },
  {
    p: "Preciso criar conta?",
    r: "Para resolver, não: você marca a alternativa e confere na hora. Com a conta, que é grátis, suas respostas ficam guardadas, o painel mostra o que revisar e a IA te ajuda.",
  },
  {
    p: "Preciso de tablet ou caneta?",
    r: "Não. Dá para escrever na lousa com o mouse, digitar a resolução ou mandar foto do caderno.",
  },
  {
    p: "O que acontece quando eu peço a resolução inteira?",
    r: "Ela aparece, depois de uma confirmação, e a questão conta como erro para voltar na revisão. As quatro dicas antes dela não contam. Em simulado, a ajuda fica desligada.",
  },
  {
    p: "A IA pode errar?",
    r: "Pode. Confira os passos, compare com o gabarito e avise na própria questão quando achar algo estranho.",
  },
];

export function Landing({ inicio }: { inicio: InicioVitrine | null }) {
  const { isAuthenticated } = useUserProfile();
  const [completos, setCompletos] = useState<DadosVitrine | null>(null);
  const [falhou, setFalhou] = useState(false);
  const resumo = useMemo(() => inicio && abrirResumo(inicio), [inicio]);
  const dados = completos ?? resumo;
  const vistas = useRef(new Set<string>());
  const [desceu, setDesceu] = useState(false);

  // O topo acompanha a página: ganha fundo assim que sai do começo
  useEffect(() => {
    const olhar = () => setDesceu(scrollY > 24);
    olhar();
    addEventListener("scroll", olhar, { passive: true });
    return () => removeEventListener("scroll", olhar);
  }, []);

  const buscar = useCallback(() => {
    fetch("/api/vitrine")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setCompletos)
      .catch((e) => {
        console.warn("Vitrine sem dados do acervo:", e);
        setFalhou(true);
      });
  }, []);
  const tentarDeNovo = () => {
    setFalhou(false);
    buscar();
  };

  useEffect(() => {
    // Endereço antigo da vitrine técnica
    if (/^#(portfolio|tech|projeto)$/.test(location.hash)) location.replace("/portfolio");
    buscar();
  }, [buscar]);

  /* Até onde a pessoa desce: um evento por seção, uma vez por visita à página. */
  const mede = useEscolha() === "sim";
  const temDados = dados !== null;
  useEffect(() => {
    if (!mede) return;
    const olho = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          // Quem disse sim no meio da página já passou pelas de cima
          if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
          olho.unobserve(e.target);
          if (vistas.current.has(e.target.id)) continue;
          vistas.current.add(e.target.id);
          medir("secao_vista", { secao: e.target.id });
        }
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    document.querySelectorAll("[data-landing] main > section[id], [data-landing] > footer").forEach((s) => olho.observe(s));
    return () => olho.disconnect();
  }, [mede, temDados]);

  const lemas = dados?.lemas || VAZIO;
  const porAssunto = useMemo(() => porMateria(dados?.provas), [dados]);

  return (
    <div
      className={s.pagina}
      data-landing
      onClick={(e) => {
        const link = (e.target as HTMLElement).closest("a");
        if (link) medir("clique_landing", { destino: (link.getAttribute("href") || "").slice(0, 80), secao: link.closest("section, footer, header")?.id || "menu" });
      }}
    >
      <header className={s.topo} data-segue data-desceu={desceu || undefined}>
        <Marca href="/landing" rotulo="LemmaS, início" />
        <Link href="/questoes" className={s.fazer}>
          Fazer questões
        </Link>
        <nav aria-label="Nesta página">
          <a href="#lemas">Lemas</a>
          <a href="#ajuda">Como a IA ajuda</a>
          <a href="#quem-faz">Quem faz</a>
        </nav>
        <Link href={isAuthenticated ? PAINEL : "/login?tab=signin"} className={s.entrar}>
          Área do aluno
        </Link>
        <BotaoNoite />
      </header>

      <main>
        <MapaLemas temConta={isAuthenticated} lemas={lemas} total={dados?.total ?? null} porAssunto={porAssunto} tentarDeNovo={falhou ? tentarDeNovo : undefined} />
        {dados && <BancoPorProva provas={dados.provas} />}
        <Rotas />
        <IndiceLemas lemas={lemas} />
        <Bussola />
        <QuemFaz />
        <section className={s.duvidas} id="duvidas">
          <h2>Antes de começar</h2>
          <div>
            {DUVIDAS.map((d) => (
              <details key={d.p}>
                <summary>{d.p}</summary>
                <p>{d.r}</p>
              </details>
            ))}
          </div>
        </section>
        <Apoio />
      </main>

      <footer className={s.rodape} id="fim">
        <div>
          <div>
            <h2>Comece hoje, por uma questão.</h2>
            <p>Com a conta, o que você acertar fica guardado e o que errar volta no dia certo para revisar.</p>
          </div>
          <div className={s.convite}>
            <Link className={`at-botao ${s.acao}`} href={isAuthenticated ? PAINEL : "/questoes"}>
              {isAuthenticated ? "Abrir meu painel" : "Fazer questões"}
            </Link>
            <Link className="at-texto" href={isAuthenticated ? "/questoes" : "/login?tab=signup"}>
              {isAuthenticated ? "Fazer questões" : "Criar minha conta grátis"}
            </Link>
          </div>
        </div>
        <nav aria-label="Rodapé">
          <span>© 2026 LemmaS</span>
          <Link href="/questoes">Questões</Link>
          <Link href="/lemas">Lemas</Link>
          <Link href="/opinioes">Segunda opinião</Link>
          <LinksLegais />
          <ApoieLemmas />
        </nav>
      </footer>
    </div>
  );
}
