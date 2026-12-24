"use client";

import { medir } from "@/lib/consentimento";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Entrada } from "@/components/atlas/Entrada";
import s from "@/components/atlas/entrada.module.css";
import { PAINEL, destinoSeguro } from "@/lib/destino";
import { createClient } from "@/lib/supabase";
import { useUserProfile } from "@/lib/use-user";
import { CPF_REPETIDO, cpfRepetido, validarCPF, formatarCPF } from "@/lib/validation";

// Opções de Escolaridade
const OPCOES_ESCOLARIDADE = [
  { id: "fundamental_incompleto", label: "Ensino Fundamental (Incompleto)" },
  { id: "fundamental_completo", label: "Ensino Fundamental (Completo)" },
  { id: "medio_cursando", label: "Ensino Médio (Cursando)" },
  { id: "medio_completo", label: "Ensino Médio (Completo)" },
  { id: "superior_cursando", label: "Ensino Superior (Cursando)" },
  { id: "superior_completo", label: "Ensino Superior (Completo)" },
  { id: "pos_graduacao", label: "Pós-graduação / Especialização / Mestrado / Doutorado" },
];

// Subtags Militares
const CONCURSOS_MILITARES = [
  "ESA",
  "EEAR",
  "EsPCEx",
  "EFOMM",
  "Colégio Naval",
  "EPCAr",
  "AFA",
  "ITA",
  "IME",
  "Outros",
];

// Foco Vestibulares
const FOCOS_VESTIBULAR = ["ENEM", "Fuvest", "Unicamp", "UERJ", "Vunesp", "Outros"];

// Matérias da faculdade que já têm questão no banco
const MATERIAS_FACULDADE = ["Cálculo", "Cálculo 3", "Álgebra Linear"];

// Segmentos Educadores
const SEGMENTOS_PROFESSOR = [
  "Ensino Fundamental",
  "Ensino Médio",
  "Pré-Vestibular / Militar",
  "Ensino Superior",
];

// Segmentos Profissionais
const SEGMENTOS_PROFISSIONAL = [
  "Curiosidade",
  "Ciência de Dados / IA",
  "Finanças / Mercado Financeiro",
  "Engenharia",
  "Carreira Acadêmica",
  "Outros",
];

// O nome interno da categoria não muda: é ele que o perfil e o banco leem
const OBJETIVOS = [
  { id: "militar", nome: "Passar em concurso militar", detalhe: "ESA, EEAR, EsPCEx, EFOMM, AFA, Colégio Naval, ITA e IME." },
  { id: "publico", nome: "Passar em outro concurso público", detalhe: "Prefeitura, banco, tribunal, polícia e outros com matemática na prova." },
  { id: "vestibular", nome: "Passar no ENEM ou no vestibular", detalhe: "ENEM, Fuvest, Unicamp, UERJ e outros." },
  { id: "faculdade", nome: "Ir bem no curso superior", detalhe: "Cálculo, Cálculo 3 e Álgebra Linear, com questões de prova do CEDERJ." },
  { id: "professor", nome: "Dar aula", detalhe: "Montar listas e achar o lema certo para explicar." },
  { id: "profissional", nome: "Aprender por conta própria", detalhe: "Para o trabalho ou por curiosidade." },
] as const;
type Objetivo = (typeof OBJETIVOS)[number]["id"];

export default function OnboardingPage() {
  const supabase = createClient();
  const router = useRouter();
  const { refresh, profile, faltaCpf, isAuthenticated, logout } = useUserProfile();
  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState("");

  // Conta antiga, com perfil montado e sem CPF: pede só o CPF. Refazer o cadastro apagaria a foto e as preferências dela.
  const [soCpf, setSoCpf] = useState(false);
  if (!soCpf && faltaCpf && profile.escolaridade) setSoCpf(true);

  // Etapa 1: Escolaridade
  const [cpf, setCpf] = useState("");
  const [erroCpf, setErroCpf] = useState("");
  const [escolaridade, setEscolaridade] = useState("");
  const [faltaEscolaridade, setFaltaEscolaridade] = useState(false);
  const [instituicaoSuperior, setInstituicaoSuperior] = useState("");
  const [cursoGraduacao, setCursoGraduacao] = useState("");

  // Etapa 2: Objetivo
  // Nada vem marcado: quem passa direto não pode sair com um plano que não escolheu
  const [categoriaObjetivo, setCategoriaObjetivo] = useState<Objetivo | null>(null);
  const [faltaObjetivo, setFaltaObjetivo] = useState(false);

  // Subcampos específicos
  const [concursosSelecionados, setConcursosSelecionados] = useState<string[]>([]);
  const [statusVestibular, setStatusVestibular] = useState<"medio" | "cursinho" | null>(null);
  const [focosVestibular, setFocosVestibular] = useState<string[]>([]);
  const [materiasFaculdade, setMateriasFaculdade] = useState<string[]>([]);
  const [segmentoProfessor, setSegmentoProfessor] = useState("Ensino Médio");
  const [instituicaoProfessor, setInstituicaoProfessor] = useState("");
  const [segmentoProfissional, setSegmentoProfissional] = useState("Curiosidade");

  const titulo = useRef<HTMLHeadingElement>(null);
  const trocou = useRef(false);
  useEffect(() => {
    if (trocou.current) titulo.current?.focus();
    trocou.current = true;
  }, [etapa]);

  const toggleConcurso = (item: string) => {
    setConcursosSelecionados((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const toggleVestibular = (item: string) => {
    setFocosVestibular((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const toggleMateria = (item: string) => {
    setMateriasFaculdade((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const handleConcluir = async () => {
    if (!categoriaObjetivo) {
      setFaltaObjetivo(true);
      return;
    }
    setSalvando(true);
    setErroSalvar("");
    const escolaridadeFormatada =
      OPCOES_ESCOLARIDADE.find((op) => op.id === escolaridade)?.label || escolaridade;
    const focoConcursoFormatado =
      categoriaObjetivo === "militar"
        ? concursosSelecionados.join(", ") || "Concursos militares"
        : categoriaObjetivo === "publico"
        ? "Concursos públicos"
        : categoriaObjetivo === "vestibular"
        ? focosVestibular.join(", ") || "ENEM e vestibulares"
        : categoriaObjetivo === "faculdade"
        ? materiasFaculdade.join(", ") || "Curso superior"
        : categoriaObjetivo === "professor"
        ? `${segmentoProfessor}${instituicaoProfessor ? ` - ${instituicaoProfessor}` : ""}`
        : segmentoProfissional;

    const perfilData = {
      escolaridade: escolaridadeFormatada,
      instituicao_superior: escolaridade === "superior_cursando" ? instituicaoSuperior : null,
      curso_graduacao: escolaridade === "superior_cursando" ? cursoGraduacao : null,
      objetivo_categoria: categoriaObjetivo,
      concursos_foco: focoConcursoFormatado,
      detalhes_objetivo: {
        concursos_militares: categoriaObjetivo === "militar" ? concursosSelecionados : null,
        vestibular:
          categoriaObjetivo === "vestibular"
            ? { status: statusVestibular, focos: focosVestibular }
            : null,
        faculdade: categoriaObjetivo === "faculdade" ? { materias: materiasFaculdade } : null,
        professor:
          categoriaObjetivo === "professor"
            ? { segmento: segmentoProfessor, instituicao: instituicaoProfessor }
            : null,
        profissional:
          categoriaObjetivo === "profissional" ? { segmento: segmentoProfissional } : null,
      },
    };

    if (typeof window !== "undefined") {
      localStorage.setItem("lemmas_onboarding_profile", JSON.stringify(perfilData));
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user?.email) {
        const cpfLimpo = cpf.replace(/\D/g, "");
        const nomeUsuario = user.user_metadata?.full_name || user.email.split("@")[0] || "Aluno LEMMAS";

        // Verifica se o usuário já tem registro em usuarios
        const { data: existente } = await supabase
          .from("usuarios")
          .select("id")
          .eq("email", user.email)
          .maybeSingle();

        const estaVerificado = Boolean(user.email_confirmed_at);

        let recusa;
        if (existente) {
          ({ error: recusa } = await supabase
            .from("usuarios")
            .update({
              cpf: cpfLimpo,
              escolaridade: escolaridadeFormatada,
              faculdade: instituicaoSuperior || null,
              curso: cursoGraduacao || null,
              concursos_foco: focoConcursoFormatado,
              motivos: JSON.stringify(perfilData),
              ...(estaVerificado ? { verificado: 1 } : {}),
            })
            .eq("email", user.email));
        } else {
          ({ error: recusa } = await supabase
            .from("usuarios")
            .insert({
              nome: nomeUsuario,
              email: user.email,
              cpf: cpfLimpo,
              escolaridade: escolaridadeFormatada,
              faculdade: instituicaoSuperior || null,
              curso: cursoGraduacao || null,
              concursos_foco: focoConcursoFormatado,
              motivos: JSON.stringify(perfilData),
              verificado: estaVerificado ? 1 : 0,
            }));
        }
        if (cpfRepetido(recusa)) {
          setErroCpf(CPF_REPETIDO);
          setSalvando(false);
          setEtapa(1);
          return;
        }
        if (recusa) throw recusa;
        // O painel e o banco de questões abrem já com o objetivo escolhido aqui
        await refresh();
      }
    } catch (err) {
      console.error("Erro ao persistir perfil no onboarding:", err);
      setErroSalvar("Não deu para guardar suas respostas agora. Confira a internet e tente de novo.");
      setSalvando(false);
      return;
    }
    medir("cadastro_concluido");
    seguir();
  };

  const seguir = () => router.push(destinoSeguro(new URLSearchParams(location.search).get("redirectTo")) ?? PAINEL);

  const guardarSoCpf = async () => {
    setSalvando(true);
    setErroSalvar("");
    try {
      const { data, error } = await supabase
        .from("usuarios")
        .update({ cpf: cpf.replace(/\D/g, "") })
        .eq("email", profile.email)
        .select("id");
      if (cpfRepetido(error)) {
        setErroCpf(CPF_REPETIDO);
        setSalvando(false);
        return;
      }
      if (error || !data?.length) throw error ?? new Error("Nenhuma conta alterada");
      await refresh();
      seguir();
    } catch (err) {
      console.error("Erro ao guardar o CPF:", err);
      setErroSalvar("Não deu para guardar o CPF agora. Confira a internet e tente de novo.");
      setSalvando(false);
    }
  };

  const marcaveis = (nome: string, itens: string[], escolhidos: string[], alternar: (item: string) => void) => (
    <fieldset>
      <legend className="mb-1 font-medium">{nome}</legend>
      <div className="grid sm:grid-cols-3 sm:gap-x-6">
        {itens.map((item) => (
          <label key={item} className="at-opcao">
            <input type="checkbox" checked={escolhidos.includes(item)} onChange={() => alternar(item)} />
            {item}
          </label>
        ))}
      </div>
    </fieldset>
  );

  if (etapa === 1) {
    return (
      <Entrada
        key="1"
        passo={soCpf ? undefined : 1}
        lado={
          <div>
            <h2>Por que o CPF?</h2>
            <p>
              Para cada pessoa ter uma conta só. E-mail dá para criar vários, CPF não: se o número já estiver em outra conta, o cadastro avisa.
            </p>
            <p className="mt-4">Ele não aparece para outros alunos, não é vendido e ninguém é cobrado por causa dele.</p>
            {!soCpf && <p className="at-apoio mt-4">Sua escolaridade ajuda a escolher por onde começar. Dá para mudar isso depois, no perfil.</p>}
          </div>
        }
      >
        <h1 ref={titulo} tabIndex={-1}>
          {soCpf ? "Falta só o seu CPF" : "Conte um pouco de você"}
        </h1>
        <p>{soCpf ? "O resto da sua conta continua como está." : "Falta esta tela e mais uma."}</p>
        <form
          className={s.campos}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!validarCPF(cpf)) {
              setErroCpf(cpf.replace(/\D/g, "").length === 11 ? "Esse CPF não existe. Confira os números." : "O CPF tem 11 números. Confira se falta algum.");
              document.getElementById("cpf")?.focus();
              return;
            }
            setErroCpf("");
            if (soCpf) {
              void guardarSoCpf();
              return;
            }
            if (!escolaridade) {
              setFaltaEscolaridade(true);
              document.getElementById("escolaridade")?.focus();
              return;
            }
            setEtapa(2);
          }}
        >
          <div className="at-campo">
            <label htmlFor="cpf">CPF</label>
            <input
              id="cpf"
              className="at-entrada tabular-nums"
              type="text"
              inputMode="numeric"
              value={cpf}
              onChange={(e) => {
                setCpf(formatarCPF(e.target.value));
                if (erroCpf) setErroCpf("");
              }}
              placeholder="000.000.000-00"
              maxLength={14}
              aria-invalid={Boolean(erroCpf)}
              aria-describedby="cpf-motivo cpf-erro"
            />
            <p id="cpf-motivo" className="at-apoio">
              Pedimos para cada pessoa ter uma conta só. Os outros alunos não veem.
            </p>
            <p id="cpf-erro" role="alert" className="text-traco-texto empty:hidden">
              {erroCpf}
            </p>
          </div>

          {!soCpf && <label className="at-campo">
            Escolaridade
            <select
              id="escolaridade"
              className="at-entrada"
              value={escolaridade}
              onChange={(e) => {
                setEscolaridade(e.target.value);
                setFaltaEscolaridade(false);
              }}
              required
              aria-invalid={faltaEscolaridade}
              aria-describedby="escolaridade-erro"
            >
              <option value="" disabled>
                Escolha
              </option>
              {OPCOES_ESCOLARIDADE.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.label}
                </option>
              ))}
            </select>
            <span id="escolaridade-erro" role="alert" className="text-traco-texto empty:hidden">
              {faltaEscolaridade ? "Escolha a sua escolaridade." : ""}
            </span>
          </label>}

          {escolaridade === "superior_cursando" && (
            <>
              <label className="at-campo">
                Onde você estuda
                <input
                  className="at-entrada"
                  type="text"
                  value={instituicaoSuperior}
                  onChange={(e) => setInstituicaoSuperior(e.target.value)}
                  placeholder="UFF, UFRJ, USP"
                />
              </label>
              <label className="at-campo">
                Curso
                <input
                  className="at-entrada"
                  type="text"
                  value={cursoGraduacao}
                  onChange={(e) => setCursoGraduacao(e.target.value)}
                  placeholder="Matemática, Engenharia"
                />
              </label>
            </>
          )}

          {soCpf && erroSalvar && (
            <p role="alert" className="text-traco-texto">
              {erroSalvar}
            </p>
          )}
          <button type="submit" className="at-botao" disabled={salvando}>
            {soCpf ? "Guardar e continuar" : "Continuar"}
          </button>
        </form>
        {isAuthenticated && (
          <button
            type="button"
            className="at-texto mt-4"
            onClick={async () => {
              await logout();
              router.push("/login?tab=signin");
            }}
          >
            Entrar com outra conta
          </button>
        )}
      </Entrada>
    );
  }

  return (
    <Entrada
      key="2"
      passo={2}
      lado={
        <div>
          <h2>O que muda com isso</h2>
          <ol className="at-rota">
            <li>Seu painel abre com questões do seu objetivo e, depois, com seus números e o que rever.</li>
            <li>O banco também mostra essas questões na frente.</li>
            <li>O resto do acervo continua aberto. Dá para trocar de objetivo no perfil.</li>
          </ol>
        </div>
      }
    >
      <h1 ref={titulo} tabIndex={-1}>
        O que te traz aqui?
      </h1>
      <p>Escolha o principal. Os outros continuam valendo.</p>

      <div className="mt-7 grid gap-7">
        <fieldset>
          <legend className="sr-only">Objetivo</legend>
          {OBJETIVOS.map((o) => (
            <label key={o.id} className="at-opcao">
              <input type="radio" name="objetivo" checked={categoriaObjetivo === o.id} onChange={() => { setCategoriaObjetivo(o.id); setFaltaObjetivo(false); }} />
              <span>
                <b className="block text-lg">{o.nome}</b>
                <span className="at-apoio">{o.detalhe}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {categoriaObjetivo === "militar" && marcaveis("Quais provas?", CONCURSOS_MILITARES, concursosSelecionados, toggleConcurso)}

        {categoriaObjetivo === "vestibular" && (
          <>
            {marcaveis("Quais provas?", FOCOS_VESTIBULAR, focosVestibular, toggleVestibular)}
            <fieldset>
              <legend className="mb-2 font-medium">Você está</legend>
              <div className="at-seg max-w-[440px]">
                <button type="button" aria-pressed={statusVestibular === "medio"} onClick={() => setStatusVestibular("medio")}>
                  No ensino médio
                </button>
                <button type="button" aria-pressed={statusVestibular === "cursinho"} onClick={() => setStatusVestibular("cursinho")}>
                  No cursinho
                </button>
              </div>
            </fieldset>
          </>
        )}

        {categoriaObjetivo === "faculdade" && marcaveis("Quais matérias?", MATERIAS_FACULDADE, materiasFaculdade, toggleMateria)}

        {categoriaObjetivo === "professor" && (
          <div className="grid max-w-[440px] gap-[18px]">
            <label className="at-campo">
              Para quem você dá aula
              <select className="at-entrada" value={segmentoProfessor} onChange={(e) => setSegmentoProfessor(e.target.value)}>
                {SEGMENTOS_PROFESSOR.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="at-campo">
              Onde, se quiser contar
              <input className="at-entrada" type="text" value={instituicaoProfessor} onChange={(e) => setInstituicaoProfessor(e.target.value)} placeholder="Colégio Pedro II" />
            </label>
          </div>
        )}

        {categoriaObjetivo === "profissional" && (
          <label className="at-campo max-w-[440px]">
            Para quê?
            <select className="at-entrada" value={segmentoProfissional} onChange={(e) => setSegmentoProfissional(e.target.value)}>
              {SEGMENTOS_PROFISSIONAL.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        )}

        {faltaObjetivo && (
          <p role="alert" className="at-aviso" data-erro>
            Escolha um objetivo para o painel abrir com as questões certas.
          </p>
        )}
        {erroSalvar && (
          <p role="alert" className="at-aviso" data-erro>
            {erroSalvar}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
          <button type="button" onClick={handleConcluir} disabled={salvando} className="at-botao">
            {salvando ? "Salvando" : "Começar"}
          </button>
          <button type="button" onClick={() => setEtapa(1)} className="at-texto">
            Voltar
          </button>
        </div>
      </div>
    </Entrada>
  );
}
