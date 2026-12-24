"use client";

import { useState, useEffect, useRef, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { AdminAnalyticsShortcut } from "@/components/AdminAnalyticsShortcut";
import { Janela } from "@/components/atlas/Janela";
import { JEITOS, OBJETIVO, type Jeito } from "@/components/atlas/perfil/jeitos";
import s from "@/components/atlas/perfil/perfil.module.css";
import { Plano } from "@/components/atlas/perfil/Plano";
import { Simbolos } from "@/components/atlas/perfil/Simbolos";
import CommunityAliasField from "@/components/community/CommunityAliasField";
import { MathText } from "@/components/math/MathDisplay";
import { useUserProfile, getInitials } from "@/lib/use-user";
import { inferirMotivacoes } from "@/lib/objetivos";
import { TRILHAS_MOTIVACOES, calcularRecomendacoesConceituais, calcularRecomendacoesBancas } from "@/lib/pedagogical-engine";

/** Os comentários mandam para cá quem ainda não escolheu o apelido. */
const ANCORA_APELIDO = "#apelido-comunidade";
const semAssinatura = () => () => {};
const mostrarSePedido = (el: HTMLElement | null) => {
  if (el && window.location.hash === ANCORA_APELIDO) el.scrollIntoView({ block: "center" });
};

const ABAS = [
  { id: "objetivo", nome: "Objetivo", titulo: "Para que você estuda", texto: "O painel e o banco usam isto para escolher o que mostrar primeiro." },
  { id: "plano", nome: "Matérias e provas", titulo: "O que entra no seu plano", texto: "Marque só o que você quer estudar. A ordem segue o seu objetivo e o que cada matéria pede antes." },
  { id: "dicas", nome: "Dicas", titulo: "Como a IA te ajuda", texto: "O jeito muda a explicação. A resposta continua sendo sua." },
  { id: "conta", nome: "Conta", titulo: "Sua conta", texto: "" },
] as const;
type Aba = (typeof ABAS)[number]["id"];

const MINUTOS = Array.from({ length: 12 }, (_, i) => (i + 1) * 15);
const METAS = Array.from({ length: 10 }, (_, i) => (i + 1) * 5);
/** Mantém na lista o valor que já veio do banco, mesmo fora das opções. */
const comValor = <T,>(opcoes: T[], atual: T) => (!atual || opcoes.includes(atual) ? opcoes : [atual, ...opcoes]);
const maiuscula = (t: string) => t.replace(/^(o|a) /, "").replace(" e a ", " e ").replace(/^./, (c) => c.toUpperCase());

const ESCOLARIDADE_OPCOES = [
  "Ensino Médio (em andamento / concluído)",
  "Cursinho Pré-Vestibular / Pré-Militar",
  "Ensino Superior (Graduação em Matemática)",
  "Ensino Superior (Outras Exatas / Engenharias / TI)",
  "Pós-Graduação / Especialização",
  "Mestrado",
  "Doutorado"
];

const FACULDADES_BRASIL = [
  "UFF - Universidade Federal Fluminense",
  "UFRJ - Universidade Federal do Rio de Janeiro",
  "USP - Universidade de São Paulo",
  "UNICAMP - Universidade Estadual de Campinas",
  "UFMG - Universidade Federal de Minas Gerais",
  "IME - Instituto Militar de Engenharia",
  "ITA - Instituto Tecnológico de Aeronáutica",
  "UERJ - Universidade do Estado do Rio de Janeiro",
  "UNESP - Universidade Estadual Paulista",
  "Outra Instituição"
];

/** Recorta no centro e reduz pela metade a cada passo: de uma vez só, o navegador pula pixels e a foto fica serrilhada. */
function compressAvatar(file: File, lado = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const corte = Math.min(img.width, img.height);
        const quadro = (tamanho: number) => {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = tamanho;
          const ctx = canvas.getContext("2d");
          if (!ctx) return null;
          ctx.imageSmoothingQuality = "high";
          return { canvas, ctx };
        };
        // Foto de câmera estoura o limite de canvas do celular: o primeiro passo já entra em 2048
        const primeiro = quadro(Math.max(1, Math.min(corte, 2048)));
        if (!primeiro) return reject(new Error("Falha ao processar imagem"));
        let { canvas, ctx } = primeiro;
        ctx.drawImage(img, (img.width - corte) / 2, (img.height - corte) / 2, corte, corte, 0, 0, canvas.width, canvas.width);
        while (canvas.width > lado) {
          const menor = quadro(Math.max(lado, Math.ceil(canvas.width / 2)));
          if (!menor) return reject(new Error("Falha ao processar imagem"));
          menor.ctx.drawImage(canvas, 0, 0, menor.canvas.width, menor.canvas.width);
          ({ canvas, ctx } = menor);
        }
        const width = canvas.width;
        const height = canvas.width;
        const webp = canvas.toDataURL("image/webp", 0.85);
        if (webp.startsWith("data:image/webp")) return resolve(webp);
        // O Safari não grava WebP e devolve PNG, bem mais pesado. No JPEG o fundo transparente viraria preto
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Falha ao processar imagem"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Falha ao ler arquivo"));
    reader.readAsDataURL(file);
  });
}

function calcularFocoSugerido(
  customFoco: string,
  selectedBancas: string[],
  selectedConceituais: string[],
  objetivoPrincipal: string | null,
  objetivosSecundarios: string[]
): string {
  if (customFoco && customFoco.trim()) {
    return customFoco.trim();
  }
  if (selectedBancas.length > 0) {
    const formatItem = (item: string) => {
      const parts = item.split("(");
      return parts[0].trim();
    };
    return selectedBancas.slice(0, 2).map(formatItem).join(" / ");
  }
  if (selectedConceituais.length > 0) {
    return selectedConceituais.slice(0, 2).join(" / ");
  }
  if (objetivoPrincipal) {
    const principalTrilha = TRILHAS_MOTIVACOES.find((t) => t.id === objetivoPrincipal);
    if (principalTrilha) return principalTrilha.titulo.split("&")[0].trim();
  }
  if (objetivosSecundarios.length > 0) {
    const secTrilha = TRILHAS_MOTIVACOES.find((t) => t.id === objetivosSecundarios[0]);
    if (secTrilha) return secTrilha.titulo.split("&")[0].trim();
  }
  return "Matemática Geral";
}

export default function PerfilPage() {
  const { profile, loading, saveProfile, logout } = useUserProfile();
  const hash = useSyncExternalStore(semAssinatura, () => window.location.hash, () => "");
  const [abaEscolhida, setAbaEscolhida] = useState<Aba | null>(null);
  const aba = abaEscolhida ?? (hash === ANCORA_APELIDO ? "conta" : "objetivo");
  const { titulo, texto } = ABAS.find((a) => a.id === aba)!;
  const [nome, setNome] = useState(profile.nome);
  const [email, setEmail] = useState(profile.email);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [salvandoFoto, setSalvandoFoto] = useState(false);
  const [fotoFeedback, setFotoFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [escolaridade, setEscolaridade] = useState(profile.escolaridade);
  const [faculdade, setFaculdade] = useState(profile.faculdade);
  const [semestre, setSemestre] = useState(profile.semestre);

  // Modelagem Pedagógica V2: Objetivo Principal exclusivo vs Objetivos Secundários
  const [objetivoPrincipal, setObjetivoPrincipal] = useState<string | null>(
    profile.objetivoPrincipal || (profile.motivacoesSelecionadas?.length ? profile.motivacoesSelecionadas[0] : null)
  );
  const [objetivosSecundarios, setObjetivosSecundarios] = useState<string[]>(
    profile.objetivosSecundarios || (profile.motivacoesSelecionadas?.length ? profile.motivacoesSelecionadas.slice(1) : [])
  );
  
  // Preferência pedagógica do tutor MathAI (soberana sobre objetivos)
  const [pedagogicalPreference, setPedagogicalPreference] = useState<Jeito>('conceitual');
  
  // Conteúdos selecionados explicitamente pelo estudante vs recomendações do motor
  const [selectedConceituais, setSelectedConceituais] = useState<string[]>(
    profile.conteudosSelecionados || profile.conceitosSelecionados || []
  );
  const [selectedBancas, setSelectedBancas] = useState<string[]>(profile.concursosSelecionados || []);

  // Rotina de Estudos: minutos diários e tipo de atividade
  const [disponibilidadeMinutos, setDisponibilidadeMinutos] = useState<number>(profile.disponibilidadeMinutos || 45);
  const [metaTipo, setMetaTipo] = useState<"questoes" | "sessoes">(profile.metaTipo || "questoes");
  const [metaQuestoesDia, setMetaQuestoesDia] = useState<number>(profile.metaQuestoesDia || 10);
  
  const [focoCustomizado, setFocoCustomizado] = useState<string>("");
  const [salvo, setSalvo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState<string | null>(null);
  const [mudou, setMudou] = useState(false);
  const [tirarFoto, setTirarFoto] = useState(false);

  const currentFoto = previewUrl || profile.fotoUrl;
  const lastLoadedUserRef = useRef<string | null>(null);

  useEffect(() => {
    setImgError(false);
  }, [profile.fotoUrl, previewUrl]);

  useEffect(() => {
    if (!loading) {
      const userKey = profile.email || (profile.id ? String(profile.id) : (profile.isGuest ? "guest" : "user"));
      if (lastLoadedUserRef.current !== userKey) {
        lastLoadedUserRef.current = userKey;
        setNome(profile.nome);
        setEmail(profile.email);
        setEscolaridade(profile.escolaridade);
        setFaculdade(profile.faculdade);
        setSemestre(profile.semestre);
        setMetaQuestoesDia(profile.metaQuestoesDia || 10);
        setDisponibilidadeMinutos(profile.disponibilidadeMinutos || 45);
        setMetaTipo(profile.metaTipo || "questoes");
        
        const motivacoesAtivas =
          profile.motivacoesSelecionadas && profile.motivacoesSelecionadas.length > 0
            ? profile.motivacoesSelecionadas
            : inferirMotivacoes(profile.focoConcurso, []);

        const prim = profile.objetivoPrincipal || (motivacoesAtivas.length > 0 ? motivacoesAtivas[0] : "fundamentos_logica_intuicao");
        const sec = profile.objetivosSecundarios || (motivacoesAtivas.length > 1 ? motivacoesAtivas.slice(1) : []);
        setObjetivoPrincipal(prim);
        setObjetivosSecundarios(sec);

        setSelectedBancas(profile.concursosSelecionados || []);
        setSelectedConceituais(profile.conteudosSelecionados || profile.conceitosSelecionados || []);
        
        const pref = profile.pedagogicalPreference as Jeito;
        if (['conceitual', 'rigor_formal', 'aplicado_ml', 'competitivo'].includes(pref)) {
          setPedagogicalPreference(pref);
        } else {
          setPedagogicalPreference('conceitual');
        }
      }
    }
  }, [loading, profile]);

  // Cálculos reativos do Motor Pedagógico V1 (100% determinístico e explicável)
  const recomendacoesConceituais = useMemo(() => {
    return calcularRecomendacoesConceituais({
      objetivoPrincipal,
      objetivosSecundarios,
      conteudosSelecionados: selectedConceituais,
    });
  }, [objetivoPrincipal, objetivosSecundarios, selectedConceituais]);

  const recomendacoesBancas = useMemo(() => {
    return calcularRecomendacoesBancas({
      objetivoPrincipal,
      objetivosSecundarios,
    });
  }, [objetivoPrincipal, objetivosSecundarios]);

  // Gestão de Objetivos (Etapa 1)
  const handleDefinirObjetivoPrincipal = (id: string) => {
    setObjetivoPrincipal(id);
    // Se o novo objetivo principal estava nos secundários, remove-o de lá
    if (objetivosSecundarios.includes(id)) {
      setObjetivosSecundarios(objetivosSecundarios.filter((x) => x !== id));
    }
  };

  const handleToggleObjetivoSecundario = (id: string) => {
    if (id === objetivoPrincipal) return; // Não pode ser principal e secundário ao mesmo tempo
    if (objetivosSecundarios.includes(id)) {
      setObjetivosSecundarios(objetivosSecundarios.filter((x) => x !== id));
    } else {
      setObjetivosSecundarios([...objetivosSecundarios, id]);
    }
  };

  // Toggle de seleção explícita pelo estudante (Etapa 3 e 4)
  const toggleConceitoSelecionado = (label: string) => {
    if (selectedConceituais.includes(label)) {
      setSelectedConceituais(selectedConceituais.filter((x) => x !== label));
    } else {
      setSelectedConceituais([...selectedConceituais, label]);
    }
  };

  const toggleBancaSelecionada = (label: string) => {
    if (selectedBancas.includes(label)) {
      setSelectedBancas(selectedBancas.filter((x) => x !== label));
    } else {
      setSelectedBancas([...selectedBancas, label]);
    }
  };

  const handleUploadFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFotoFeedback("Escolha uma imagem PNG, JPG ou WebP.");
      return;
    }

    try {
      setSalvandoFoto(true);
      const dataUrl = await compressAvatar(file);
      setPreviewUrl(dataUrl);
      setImgError(false);
      await saveProfile({ fotoUrl: dataUrl });
      setFotoFeedback("Foto trocada.");
      setTimeout(() => setFotoFeedback(null), 3000);
    } catch (err) {
      console.error("Erro ao salvar foto de perfil:", err);
      setFotoFeedback("Não deu para usar essa foto. Tente uma menor.");
    } finally {
      setSalvandoFoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleEscolherSimbolo = async (imagem: string) => {
    try {
      setSalvandoFoto(true);
      setPreviewUrl(imagem);
      setImgError(false);
      await saveProfile({ fotoUrl: imagem });
      setFotoFeedback("Símbolo escolhido.");
      setTimeout(() => setFotoFeedback(null), 3000);
    } catch {
      setPreviewUrl(null);
      setFotoFeedback("Não deu para salvar agora. Tente de novo.");
    } finally {
      setSalvandoFoto(false);
    }
  };

  const handleRemoverFoto = async () => {
    setTirarFoto(false);
    try {
      setSalvandoFoto(true);
      setPreviewUrl(null);
      await saveProfile({ fotoUrl: null });
      setFotoFeedback("Foto retirada.");
      setTimeout(() => setFotoFeedback(null), 3000);
    } catch (err) {
      console.error("Erro ao remover foto:", err);
      setFotoFeedback("Não deu para tirar a foto agora. Tente de novo.");
    } finally {
      setSalvandoFoto(false);
    }
  };

  const focoFinal = useMemo(() => {
    return calcularFocoSugerido(
      focoCustomizado,
      selectedBancas,
      selectedConceituais,
      objetivoPrincipal,
      objetivosSecundarios
    );
  }, [focoCustomizado, selectedBancas, selectedConceituais, objetivoPrincipal, objetivosSecundarios]);

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    const motivacoesConsolidadas = [
      ...(objetivoPrincipal ? [objetivoPrincipal] : []),
      ...objetivosSecundarios.filter((s) => s !== objetivoPrincipal),
    ];

    setErroSalvar(null);
    try {
      await saveProfile({
        nome,
        email,
        fotoUrl: currentFoto,
        escolaridade,
        faculdade,
        semestre,
        metaQuestoesDia,
        disponibilidadeMinutos,
        metaTipo,
        objetivoPrincipal,
        objetivosSecundarios,
        conteudosSelecionados: selectedConceituais,
        conteudosRecomendados: recomendacoesConceituais.map((r) => r.topicId),
        concursosSelecionados: selectedBancas,
        conceitosSelecionados: selectedConceituais,
        motivacoesSelecionadas: motivacoesConsolidadas,
        focoConcurso: focoFinal,
        pedagogicalPreference,
      });
    } catch (err) {
      setErroSalvar(err instanceof Error ? err.message : "Não deu para salvar agora. Tente de novo.");
      return;
    } finally {
      setSalvando(false);
    }
    setMudou(false);
    setSalvo(true);
    setTimeout(() => setSalvo(false), 3000);
  };

  const userInitials = getInitials(nome);

  // Estimativa pedagógica realista de tempo por questão/sessão
  const tempoMedioEstimado = useMemo(() => {
    if (!metaQuestoesDia || metaQuestoesDia <= 0) return 0;
    return Math.max(1, Math.round((disponibilidadeMinutos / metaQuestoesDia) * 10) / 10);
  }, [disponibilidadeMinutos, metaQuestoesDia]);

  if (loading) {
    return (
      <p role="status" className="at-pagina at-apoio">
        Buscando o seu perfil…
      </p>
    );
  }

  if (profile.isGuest) {
    return (
      <div className="at-pagina">
        <h1 className="at-titulo">O seu plano de estudo mora aqui</h1>
        <p className="mt-4 max-w-[52ch]">Com uma conta você diz para o que estuda, escolhe o jeito das dicas e guarda o seu mapa de revisões. É grátis.</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/login?tab=signup" className="at-botao">
            Criar conta
          </Link>
          <Link href="/login" className="at-texto">
            Já tenho conta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="at-pagina">
      <div className="at-seg at-vistas" role="group" aria-label="Partes do perfil">
        {ABAS.map((a) => (
          <button key={a.id} type="button" aria-pressed={aba === a.id} onClick={() => setAbaEscolhida(a.id)}>
            {a.nome}
          </button>
        ))}
      </div>
      <header className={s.topo}>
        <h1 className="at-titulo">{titulo}</h1>
        {texto && <p className="at-apoio">{texto}</p>}
      </header>

      {aba === "conta" && (
        <div className={s.pessoa}>
          <button type="button" className={s.foto} onClick={() => fileInputRef.current?.click()} disabled={salvandoFoto} aria-label="Trocar a foto do perfil">
            {currentFoto && !imgError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={currentFoto} alt="" onError={() => setImgError(true)} />
            ) : (
              userInitials
            )}
          </button>
          <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleUploadFoto} className="hidden" />
          <div>
            <p>
              <b>{nome || "Estudante"}</b>
            </p>
            <p className="at-apoio">
              {email || "Sem e-mail cadastrado"}
              {!profile.emailVerificado && ", ainda não confirmado"}
            </p>
            <div className="flex flex-wrap items-center gap-x-5">
              <button type="button" className="at-texto" onClick={() => fileInputRef.current?.click()} disabled={salvandoFoto}>
                {salvandoFoto ? "Salvando a foto…" : currentFoto ? "Trocar foto" : "Pôr uma foto"}
              </button>
              {currentFoto && (
                <button type="button" className="at-texto" onClick={() => setTirarFoto(true)} disabled={salvandoFoto}>
                  Tirar foto
                </button>
              )}
              {fotoFeedback && <span role="status">{fotoFeedback}</span>}
            </div>
            <p className="mt-3">Não quer mostrar o rosto? Use um símbolo.</p>
            <Simbolos atual={currentFoto} ocupado={salvandoFoto} aoEscolher={handleEscolherSimbolo} />
            <p className="at-apoio mt-2">A foto ou o símbolo aparece junto do seu apelido nos comentários, para todo mundo.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSalvar} onChange={() => setMudou(true)}>
        {aba === "objetivo" && (
          <>
            <div className={s.campos}>
              <label className="at-campo">
                Objetivo principal
                <select className="at-entrada" value={objetivoPrincipal ?? ""} onChange={(e) => handleDefinirObjetivoPrincipal(e.target.value)}>
                  {objetivoPrincipal === null && <option value="">Escolher</option>}
                  {TRILHAS_MOTIVACOES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {maiuscula(OBJETIVO[t.id] ?? t.titulo)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="at-campo">
                Tempo por dia
                <select className="at-entrada" value={disponibilidadeMinutos} onChange={(e) => setDisponibilidadeMinutos(Number(e.target.value))}>
                  {comValor(MINUTOS, disponibilidadeMinutos).map((m) => (
                    <option key={m} value={m}>
                      {m} minutos
                    </option>
                  ))}
                </select>
              </label>
              <div className="at-campo">
                <span id="meta-por-dia">Meta por dia</span>
                <div className={s.meta} role="group" aria-labelledby="meta-por-dia">
                  <select className="at-entrada" aria-label="Quantidade" value={metaQuestoesDia} onChange={(e) => setMetaQuestoesDia(Number(e.target.value))}>
                    {comValor(METAS, metaQuestoesDia).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <select className="at-entrada" aria-label="Tipo de meta" value={metaTipo} onChange={(e) => setMetaTipo(e.target.value as "questoes" | "sessoes")}>
                    <option value="questoes">questões</option>
                    <option value="sessoes">sessões</option>
                  </select>
                </div>
                <span className="at-apoio font-normal">
                  Dá uns {tempoMedioEstimado.toLocaleString("pt-BR")} {tempoMedioEstimado === 1 ? "minuto" : "minutos"} por {metaTipo === "questoes" ? "questão" : "sessão"}.
                </span>
              </div>
            </div>
            <fieldset className={s.parte}>
              <legend>Também me interessa</legend>
              <div className={s.duas}>
                {TRILHAS_MOTIVACOES.filter((t) => t.id !== objetivoPrincipal).map((t) => (
                  <label key={t.id} className="at-opcao">
                    <input type="checkbox" checked={objetivosSecundarios.includes(t.id)} onChange={() => handleToggleObjetivoSecundario(t.id)} />
                    {maiuscula(OBJETIVO[t.id] ?? t.titulo)}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {aba === "plano" && (
          <>
            <Plano
              materias={recomendacoesConceituais}
              provas={recomendacoesBancas}
              materiasMarcadas={selectedConceituais}
              provasMarcadas={selectedBancas}
              aoMarcarMateria={toggleConceitoSelecionado}
              aoMarcarProva={toggleBancaSelecionada}
              aoLimpar={() => {
                setSelectedBancas([]);
                setSelectedConceituais([]);
                setMudou(true);
              }}
            />
            <div className={s.parte}>
              <label className="at-campo max-w-xl">
                Concurso ou prova que não está na lista (opcional)
                <input type="text" className="at-entrada" value={focoCustomizado} onChange={(e) => setFocoCustomizado(e.target.value)} placeholder="Ex.: professor da SEEDUC, PROFMAT" />
              </label>
              <p className="at-apoio mt-2">Vai junto quando você pede uma dica. Do jeito que está: {focoFinal}.</p>
            </div>
          </>
        )}

        {aba === "dicas" && (
          <div className={s.dicas}>
            <fieldset>
              <legend className="sr-only">Jeito das dicas</legend>
              {JEITOS.map((j) => (
                <label key={j.id} className="at-opcao">
                  <input type="radio" name="jeito" checked={pedagogicalPreference === j.id} onChange={() => setPedagogicalPreference(j.id)} />
                  <span>
                    <b className="block">{j.nome}</b>
                    <span className="at-apoio">{j.explica}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <section className={s.previa} aria-live="polite">
              <h2>Como fica uma dica</h2>
              <p className="mt-4 font-medium">
                <MathText text="Quantas diagonais tem um polígono de $n$ lados?" />
              </p>
              <ol className="at-rota mt-4">
                <li>
                  <MathText text={JEITOS.find((j) => j.id === pedagogicalPreference)!.dica} />
                </li>
              </ol>
              <p className="at-apoio">Exemplo escrito por nós. As suas são feitas na hora, para a questão aberta.</p>
            </section>
          </div>
        )}

        {aba === "conta" && (
          <div className={s.campos}>
            <label className="at-campo">
              Nome completo
              <input type="text" className="at-entrada" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />
            </label>
            <label className="at-campo">
              Escolaridade
              <select className="at-entrada" value={escolaridade} onChange={(e) => setEscolaridade(e.target.value)}>
                {!escolaridade && <option value="">Escolher</option>}
                {comValor(ESCOLARIDADE_OPCOES, escolaridade).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
            <label className="at-campo">
              Onde estuda
              <select className="at-entrada" value={faculdade} onChange={(e) => setFaculdade(e.target.value)}>
                {!faculdade && <option value="">Escolher</option>}
                {comValor(FACULDADES_BRASIL, faculdade).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className="at-campo">
              Semestre ou período
              <input type="text" className="at-entrada" value={semestre} onChange={(e) => setSemestre(e.target.value)} placeholder="Ex.: 5º período" />
            </label>
          </div>
        )}

        {(mudou || salvo) && (
          <div className={s.salvar} data-barra>
            <span role="status">{salvo ? "Salvo na sua conta." : erroSalvar ?? "Você mudou o seu perfil e ainda não salvou."}</span>
            {!salvo && (
              <button type="submit" className="at-botao at-curto" disabled={salvando}>
                {salvando ? "Salvando…" : "Salvar"}
              </button>
            )}
          </div>
        )}
      </form>

      {aba === "conta" && (
        <>
          <div ref={mostrarSePedido} className={s.parte}>
            <CommunityAliasField />
          </div>
          <ul className={s.linhas}>
            <li>
              <span>
                <b>Dados para nota fiscal</b>
                <span>Só para quem tiver um plano pago. A sua conta é grátis e não precisa disto.</span>
              </span>
              <Link href="/perfil/faturamento" className="at-texto">
                Abrir
              </Link>
            </li>
            <AdminAnalyticsShortcut />
            <li>
              <span>
                <b>Sair da conta</b>
                <span>As suas respostas e revisões continuam guardadas.</span>
              </span>
              <button type="button" className="at-texto" onClick={logout}>
                Sair
              </button>
            </li>
          </ul>
        </>
      )}

      {tirarFoto && (
        <Janela titulo="Tirar a foto?" aoFechar={() => setTirarFoto(false)} largura={440}>
          <p className="mt-3">No lugar dela aparecem as suas iniciais, {userInitials}.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" className="at-botao" onClick={handleRemoverFoto}>
              Tirar foto
            </button>
            <button type="button" className="at-texto" onClick={() => setTirarFoto(false)}>
              Deixar como está
            </button>
          </div>
        </Janela>
      )}
    </div>
  );
}
