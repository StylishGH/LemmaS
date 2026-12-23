/* Conferir a resolução nunca pode virar um jeito de ver o gabarito. */

const SO_RESULTADO = [
  /^\(?[a-e]\)?$/i,
  /^(?:resposta|gabarito|letra|op[çc][ãa]o|resultado|alternativa)\s*(?:é|e|:|=)?\s*\(?(?:[a-e]|-?\d+(?:[.,]\d+)?)\)?$/i,
  /^-?\d+(?:[.,]\d+)?$/,
  /^[a-z]\s*=\s*-?\d+(?:[.,]\d+)?$/i,
];

/** A leitura da lousa ou da foto achou só um resultado, sem conta nenhuma. */
export function soResultado(transcricao: unknown): boolean {
  if (typeof transcricao !== "string") return false;
  const limpa = transcricao.replace(/\\(?:text|mathrm|boxed)\{([^{}]*)\}/g, "$1").replace(/\{,\}/g, ",").replace(/\$|\\[,;! ]/g, "").replace(/\s+/g, " ").trim().replace(/\.$/, "");
  return SO_RESULTADO.some((p) => p.test(limpa));
}

const ENTREGA = /\b(?:alternativa|op[çc][ãa]o|letra|resposta|gabarito|resultado)\s+(?:oficial\s+|final\s+)?(?:corret|cert|é\b|oficial\b)|\b(?:corret|cert)[oa]s?\s+(?:é|seria)\b|\bgabarito\b/i;

/** O número que a IA achou, se o aluno ainda não o viu no enunciado nem na própria conta. */
export function numeroSecreto(resposta: unknown, jaVisto: string): RegExp | undefined {
  const numeros = String(resposta ?? "").replace(/\{,\}/g, ",").match(/\d+(?:[.,]\d+)?/g) ?? [];
  if (numeros.length !== 1) return undefined;
  const n = numeros[0].replace(/[.,]/g, "[.,]");
  if (new RegExp(`(?<![\\d.,])${n}(?!\\d)`).test(jaVisto.replace(/\{,\}/g, ","))) return undefined;
  if (numeros[0].length > 1) return new RegExp(`(?<![\\d.,])${n}(?!\\d)`, "i");
  // Um algarismo só aparece em qualquer conta: esse conta como resposta depois de um sinal de igual ou de "o valor encontrado é"
  const fim = `${n}(?![\\d.,]\\d|\\d|\\s*[-+*/\\\\^a-z(])`;
  const dito = "(?:valor|result\\w+|resposta|solução|total|quantidade|encontrad[oa]s?|obtid[oa]s?|\\$[a-z]\\$)[^.!?=]{0,40}?\\s(?:é|são|vale|dá|deu|seria|será|igual a|deve ser|em)(?:\\s+de)?\\s+\\$?\\s*";
  return new RegExp(`=\\s*${fim}|${dito}${n}(?![\\d.,]\\d|\\d)`, "i");
}

/** Tira as frases que contam qual é a resposta. Se não sobrar nada, devolve vazio. */
export function semResposta(texto: unknown, secreto?: RegExp): string {
  if (typeof texto !== "string") return "";
  // Corta em fim de frase, sem quebrar número decimal nem fórmula entre cifrões
  const frases = texto.match(/(?:\$\$[\s\S]*?\$\$|\$[^$]*\$|[^.!?]|[.!?](?!\s|$))+(?:[.!?]+(?=\s|$))?\s*/g) ?? [texto];
  return frases.filter((f) => !ENTREGA.test(f) && !secreto?.test(f.replace(/\{,\}/g, ","))).join("").trim();
}

type Avaliacao = Record<string, unknown>;

/** Vale enquanto a resolução não está certa. Depois de aprovada, não há o que esconder. */
export function protegerResposta(bruta: Avaliacao, jaVisto = ""): Avaliacao {
  // A conta que a IA fez para conferir fica no servidor
  const { minha_conta: _conta, minha_resposta: resposta, resposta_do_estudante: _dele, respostas_iguais: iguais, ...a } = bruta;
  if (a.veredito === "aprovado" && String(iguais) !== "false") return a;
  if (a.veredito === "aprovado") {
    const aviso = "O caminho é bom, mas a resposta final não fecha com o enunciado.";
    return {
      ...a,
      veredito: "parcial",
      status_resolucao: "erro_conta_sinal",
      resultado_final_correto: false,
      alternativa_identificada: null,
      feedback_latex: aviso,
      diagnostico: aviso,
      metodo_alternativo: null,
      dica_proximo_passo: "Coloque a sua resposta de volta no enunciado: ela cumpre tudo o que ele pede?",
    };
  }
  if (soResultado(a.transcricao_latex)) {
    return {
      ...a,
      veredito: "sem_desenvolvimento",
      desenvolvimento_presente: false,
      resultado_final_correto: false,
      alternativa_identificada: null,
      status_resolucao: "incompleto",
      etapas_corretas: [],
      passos: [],
      erros_identificados: [],
      linha_do_erro: null,
      metodo_alternativo: null,
      feedback_latex: "Aqui só há um resultado, sem a conta que leva até ele.",
      diagnostico: "Aqui só há um resultado, sem a conta que leva até ele.",
      dica_proximo_passo: "Escreva de onde veio esse número: qual foi a primeira conta que você fez?",
    };
  }
  const secreto = numeroSecreto(resposta, `${jaVisto} ${a.transcricao_latex ?? ""}`);
  const limpar = (t: unknown) => semResposta(t, secreto);
  const lista = (v: unknown) => (Array.isArray(v) ? v.map(limpar).filter(Boolean) : v);
  const diagnostico = limpar(a.diagnostico);
  const feedback = limpar(a.feedback_latex);
  const reserva = "A resolução ainda não fecha. Releia cada passagem e veja se ela segue da anterior.";
  return {
    ...a,
    diagnostico: diagnostico || feedback || reserva,
    feedback_latex: feedback || diagnostico || reserva,
    dica_proximo_passo: limpar(a.dica_proximo_passo) || null,
    linha_do_erro: limpar(a.linha_do_erro) || null,
    metodo_alternativo: null,
    etapas_corretas: lista(a.etapas_corretas),
    passos: lista(a.passos),
    erros_identificados: lista(a.erros_identificados),
  };
}
