/**
 * Os textos dos lemas chegam do banco com a conta escrita à mão no meio da frase:
 * "distância de P(x_0, y_0) à reta", "S = sqrt(p(p-a))". Aqui cada conta vira $…$
 * para o KaTeX, e a frase em volta fica como está. O dado original não muda.
 */

const FUNCOES: Record<string, string> = {
  sqrt: "\\sqrt", sen: "\\operatorname{sen}", sin: "\\operatorname{sen}", cos: "\\cos", tan: "\\tan", tg: "\\operatorname{tg}", cotg: "\\operatorname{cotg}", cossec: "\\operatorname{cossec}", sec: "\\sec", csc: "\\csc", cot: "\\cot",
  arcsin: "\\arcsin", arcsen: "\\arcsin", arccos: "\\arccos", arctan: "\\arctan", arctg: "\\arctan", sinh: "\\sinh", cosh: "\\cosh", tanh: "\\tanh",
  log: "\\log", ln: "\\ln", exp: "\\exp", det: "\\det", max: "\\max", min: "\\min", lim: "\\lim", mdc: "\\operatorname{mdc}", mmc: "\\operatorname{mmc}", cis: "\\operatorname{cis}",
  arg: "\\arg", dim: "\\dim", Var: "\\operatorname{Var}", Cov: "\\operatorname{Cov}", tr: "\\operatorname{tr}", sum: "\\sum", int: "\\int", prod: "\\prod",
};
const SIMBOLOS: Record<string, string> = {
  pi: "\\pi", omega: "\\omega", theta: "\\theta", alpha: "\\alpha", alfa: "\\alpha", beta: "\\beta", gamma: "\\gamma", delta: "\\delta", lambda: "\\lambda", mu: "\\mu", sigma: "\\sigma", phi: "\\varphi",
  rho: "\\rho", epsilon: "\\varepsilon", infinito: "\\infty", inf: "\\infty", infinity: "\\infty", oo: "\\infty",
};
/** Os mesmos símbolos quando vêm como caractere: "|α − p/q| < C/q^n". */
const CARACTERES: Record<string, string> = {
  α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\varepsilon", θ: "\\theta", λ: "\\lambda", μ: "\\mu", π: "\\pi", ρ: "\\rho", σ: "\\sigma", τ: "\\tau", φ: "\\varphi", ω: "\\omega", Δ: "\\Delta", Ω: "\\Omega", "∞": "\\infty",
};
const OPERADORES: [string, string][] = [
  ["<=>", "\\iff"], ["<->", "\\leftrightarrow"], ["=>", "\\Rightarrow"], ["->", "\\to"], [">=", "\\ge"], ["<=", "\\le"], ["!=", "\\ne"], ["+-", "\\pm"], ["...", "\\dots"],
  ["=", "="], ["<", "<"], [">", ">"], ["+", "+"], ["-", "-"], ["*", "\\cdot"], ["/", "/"], ["~", "\\approx"], ["≥", "\\ge"], ["≤", "\\le"], ["≠", "\\ne"], ["±", "\\pm"], ["·", "\\cdot"], ["−", "-"], ["≡", "\\equiv"], ["≢", "\\not\\equiv"], ["→", "\\to"],
];
/** Palavras curtas do português que não são letras de uma conta. */
const PALAVRA = /^(?:a|e|o|as|os|ao|da|de|do|em|se|ou|um|na|no|que|com|por|sem|são|vez|par|via|uma|dos|das|nos|nas|mas|seu|sua|for|ser|tem|ele|ela|há|é|à|às|até|já|só|ex|lei|IME|ITA|CN|AFA|EN|EFOMM|OBM|IMO|PA|PG|MA|MG|MH|MQ|LAL|LLL|ALA|AA|TFA|TVM)$/i;
const LETRA = /[A-Za-zÀ-ÿ]/;
const EXPOENTES: Record<string, string> = { "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "ⁿ": "n" };
/** Funções que aceitam o argumento depois de um espaço: "\\ln x". */
const COM_ARGUMENTO = /^\\(?:sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|log|ln|exp)$/;

interface Pedaco {
  fim: number;
  tex: string;
  /** Tem expoente, índice, raiz, comparação…: com certeza é conta. */
  forte: boolean;
}

const espacos = (s: string, i: number) => {
  while (s[i] === " ") i++;
  return i;
};

/** Posição logo depois do par que fecha s[i], ou -1. */
function fecha(s: string, i: number): number {
  const pares: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
  const pilha: string[] = [];
  for (let k = i; k < s.length; k++) {
    if (pares[s[k]]) pilha.push(pares[s[k]]);
    else if (s[k] === pilha.at(-1)) {
      pilha.pop();
      if (!pilha.length) return k + 1;
    } else if (")]}".includes(s[k])) return -1;
  }
  return -1;
}

/** O trecho inteiro é uma lista de contas separadas por vírgula, como "x_0, y_0"? */
function lista(s: string): Pedaco | null {
  const partes: string[] = [];
  let i = 0;
  let forte = false;
  for (;;) {
    const p = conta(s, espacos(s, i), true);
    if (!p) return null;
    partes.push(p.tex);
    forte ||= p.forte;
    i = espacos(s, p.fim);
    if (i >= s.length) return { fim: i, tex: partes.join(", "), forte };
    if (s[i] !== "," && s[i] !== ";") return null;
    i++;
  }
}

function indices(s: string, i: number, tex: string): Pedaco {
  let forte = false;
  for (;;) {
    if (s[i] === "'" && !forte) tex += "'";
    else if (s[i] === "!" && s[i + 1] !== "=") tex += "!";
    else if (EXPOENTES[s[i]]) {
      tex += `^{${EXPOENTES[s[i]]}}`;
      forte = true;
    }
    else if ((s[i] === "^" || s[i] === "_") && s[i + 1]) {
      const sinal = s[i];
      const k = i + 1;
      let dentro: string | null = null;
      let fim = -1;
      if (s[k] === "{" || s[k] === "(") {
        fim = fecha(s, k);
        if (fim > 0) {
          const miolo = s.slice(k + 1, fim - 1);
          dentro = lista(miolo)?.tex ?? (sinal === "_" && /^[\w ,=]+$/.test(miolo) ? `\\text{${miolo}}` : null);
        }
      } else {
        const m = /^(?:-?\d+|[+-](?![\w(])|\*|-?[A-Za-z]+\d*)/.exec(s.slice(k));
        if (m) {
          fim = k + m[0].length;
          const nome = m[0].replace(/^-/, "");
          dentro = SIMBOLOS[nome] ? m[0].replace(nome, SIMBOLOS[nome]) : /^[A-Za-z]{3,}/.test(nome) ? `\\text{${m[0]}}` : m[0];
        }
      }
      if (dentro === null) return { fim: i, tex, forte };
      tex += `${sinal}{${dentro}}`;
      forte = true;
      i = fim;
      continue;
    } else return { fim: i, tex, forte };
    i++;
  }
}

/** √(…) escrito com o símbolo. */
function raiz(s: string, i: number): Pedaco | null {
  const fim = fecha(s, i + 1);
  const miolo = fim > 0 ? lista(s.slice(i + 2, fim - 1)) : null;
  return miolo && { ...indices(s, fim, `\\sqrt{${miolo.tex}}`), forte: true };
}

/** Um fator: número, letra, função, grupo entre parênteses, com seus índices e expoentes. */
function fator(s: string, i: number, colado: boolean): Pedaco | null {
  const c = s[i];
  if (!c) return null;
  if (c === "(" || c === "[" || c === "{") {
    const fim = fecha(s, i);
    if (fim < 0) return null;
    const miolo = lista(s.slice(i + 1, fim - 1));
    if (!miolo) return null;
    const [abre, fechaTex] = c === "{" ? ["\\{", "\\}"] : [c, s[fim - 1]];
    const r = indices(s, fim, `${abre}${miolo.tex}${fechaTex}`);
    return { ...r, forte: r.forte || miolo.forte };
  }
  if (s.startsWith("||", i)) {
    // "||u x v||": norma, e o x entre vetores é o produto vetorial
    const fim = s.indexOf("||", i + 2);
    const miolo = fim > i + 2 ? lista(s.slice(i + 2, fim)) : null;
    return miolo && { ...indices(s, fim + 2, `\\|${miolo.tex.replace(/\\,x\\,/g, " \\times ")}\\|`), forte: true };
  }
  if (c === "|") {
    const fim = s.indexOf("|", i + 1);
    const miolo = fim > i + 1 ? lista(s.slice(i + 1, fim)) : null;
    if (!miolo) return null;
    const r = indices(s, fim + 1, `|${miolo.tex}|`);
    return { ...r, forte: true };
  }
  const numero = /^\d+(?:[.,]\d+)?/.exec(s.slice(i));
  if (numero) {
    // "2ª ordem", "4%": o número é da frase
    if (/[ªº°%]/.test(s[i + numero[0].length] || "")) return null;
    return indices(s, i + numero[0].length, numero[0].replace(",", "{,}"));
  }
  if (c === "\\") {
    const m = /^\\[a-zA-Z]+(?:\{[^{}]*\})*/.exec(s.slice(i));
    if (!m) return null;
    const r = indices(s, i + m[0].length, `${m[0].replace(/^\\sin$/, "\\operatorname{sen}")} `);
    const alvo = COM_ARGUMENTO.test(m[0]) && s[r.fim] === " " ? argumento(s, espacos(s, r.fim)) : null;
    return alvo ? { fim: alvo.fim, tex: r.tex + alvo.tex, forte: true } : { ...r, forte: true };
  }
  if (CARACTERES[c]) return indices(s, i + 1, `${CARACTERES[c]} `);
  if (c === "⌊") {
    const fim = s.indexOf("⌋", i);
    const miolo = fim > 0 ? lista(s.slice(i + 1, fim)) : null;
    return miolo && { ...indices(s, fim + 1, `\\lfloor ${miolo.tex} \\rfloor`), forte: true };
  }
  if (c === "Σ" || c === "∫") {
    const corpo = fatores(s, espacos(s, i + 1), false);
    return corpo && { fim: corpo.fim, tex: `${c === "Σ" ? "\\sum" : "\\int"} ${corpo.tex}`, forte: true };
  }
  if (c === "√" && s[i + 1] === "(") return raiz(s, i);
  if (c === "√") {
    const m = /^(?:\d+|[a-z](?![A-Za-zÀ-ÿ]))/.exec(s.slice(i + 1));
    return m && { ...indices(s, i + 1 + m[0].length, `\\sqrt{${m[0]}}`), forte: true };
  }
  const nome = /^[A-Za-z]+/.exec(s.slice(i))?.[0];
  if (!nome || LETRA.test(s[i + nome.length] || "")) return null;
  const depois = s[i + nome.length] || "";
  if (FUNCOES[nome]) {
    let r = indices(s, i + nome.length, FUNCOES[nome]);
    if (/^(?:sum|int|prod|lim)$/.test(nome)) {
      const k = espacos(s, r.fim);
      const corpo = fatores(s, k, false);
      return corpo ? { fim: corpo.fim, tex: `${r.tex} ${corpo.tex}`, forte: true } : r.forte ? r : null;
    }
    if (s[r.fim] === "(") {
      const fim = fecha(s, r.fim);
      const miolo = fim > 0 ? lista(s.slice(r.fim + 1, fim - 1)) : null;
      if (!miolo) return null;
      r = indices(s, fim, nome === "sqrt" ? `\\sqrt{${miolo.tex}}` : `${r.tex}(${miolo.tex})`);
      return { ...r, forte: true };
    }
    // "sen x", "ln x"
    const k = espacos(s, r.fim);
    // "sen²x": depois do expoente, o x vem colado
    const alvo = nome !== "sqrt" && (k > r.fim || r.forte) ? argumento(s, k) : null;
    // "ln P(y|x, w)": se o parêntese do argumento não foi lido, a conta sairia pela metade
    return alvo && s[alvo.fim] !== "(" ? { fim: alvo.fim, tex: `${r.tex} ${alvo.tex}`, forte: true } : null;
  }
  if (SIMBOLOS[nome]) {
    const r = indices(s, i + nome.length, `${SIMBOLOS[nome]} `);
    return { ...r, forte: true };
  }
  if (nome.length > 1 && !colado && PALAVRA.test(nome) && !/[_^]/.test(depois)) return null;
  // "(com ω = 1)": dentro dos parênteses letra solta é conta, mas estas continuam sendo palavras
  if (/^(?:com|sem|por|que|dos|das|nos|nas|uma|mas|seu|sua)$/.test(nome)) return null;
  // "2ab", "mn", "XY": produto de letras. Mais que três letras é palavra.
  if (nome.length > 3) return null;
  // "r1", "PF2": o número colado é índice
  const indice = nome.length < 3 ? /^\d(?!\d)/.exec(depois)?.[0] : undefined;
  if (indice) return indices(s, i + nome.length + 1, `${nome}_{${indice}}`);
  return indices(s, i + nome.length, nome);
}

/** O "2x" de "sen 2x". */
const argumento = (s: string, i: number) => (/^\d*[A-Za-z](?![A-Za-zÀ-ÿ])/.test(s.slice(i)) && !/^[aeo]\s/.test(s.slice(i)) ? fatores(s, i, false) : null);

/** Fatores colados (2ab, n(n+1), x_1x_2) ou separados por espaço quando não há dúvida (x e^x, f dx). */
function fatores(s: string, i: number, colado: boolean, dentro = false): Pedaco | null {
  let r = fator(s, i, colado);
  while (r) {
    const c = s[r.fim];
    // "a x^2" no meio da frase: o "a" é artigo
    if (c === " " && (dentro || !/^[aeo]$/i.test(s.slice(i, r.fim)))) {
      const k = espacos(s, r.fim);
      const resto = s.slice(k);
      const diferencial = r.forte && /^d[xyztruvsAV](?![A-Za-zÀ-ÿ(])/.test(resto);
      const letra = dentro && /^[A-Za-z](?![A-Za-zÀ-ÿ])/.test(resto) && !/^[aeo](?![\^_])/.test(resto);
      const outro = diferencial || letra || /^(?:\\[a-z]|[A-Za-z][\^_])/.test(resto) || (dentro && /^[a-z]{2,}/.test(resto)) ? fator(s, k, false) : null;
      if (!outro || LETRA.test(s[outro.fim] || "")) break;
      r = { fim: outro.fim, tex: `${r.tex}\\,${outro.tex}`, forte: r.forte || outro.forte };
      continue;
    }
    if (!c || !(CARACTERES[c] || /[A-Za-z0-9([{\\√⌊]/.test(c))) break;
    const outro = fator(s, r.fim, true);
    if (!outro) break;
    r = { fim: outro.fim, tex: r.tex + outro.tex, forte: r.forte || outro.forte };
  }
  // "2x + 1", mas "3 lados": palavra grudada não é conta
  return r && LETRA.test(s[r.fim] || "") ? null : r;
}

/** Fatores e operadores em sequência, a maior conta que começa em i. */
function conta(s: string, i: number, dentro = false): Pedaco | null {
  let tex = "";
  let k = i;
  if (/[-+−]/.test(s[k] || "") && /[\w(\\]/.test(s[k + 1] || "")) tex = s[k++].replace("−", "-");
  if (s.startsWith("...", k)) {
    tex = "\\dots";
    k += 3;
  }
  let atual: Pedaco | null = tex === "\\dots" ? { fim: k, tex: "", forte: false } : fatores(s, k, dentro, dentro);
  if (!atual) return null;
  tex += atual.tex;
  let { fim, forte } = atual;
  for (;;) {
    k = espacos(s, fim);
    const op = OPERADORES.find(([o]) => s.startsWith(o, k));
    if (!op) break;
    const junto = k === fim;
    let j = espacos(s, k + op[0].length);
    if (op[0] === "...") {
      tex += " \\dots";
      fim = k + 3;
      continue;
    }
    // "Gauss - o método", "a/b": traço e barra só com o mesmo espaço dos dois lados
    if ((op[0] === "-" || op[0] === "/") && junto !== (j === k + op[0].length)) break;
    let sinal = "";
    if (s[j] === "-" && /[\w(\\]/.test(s[j + 1] || "")) {
      sinal = "-";
      j++;
    }
    if (s.startsWith("...", j)) {
      tex += ` ${op[1]} \\dots`;
      fim = j + 3;
      continue;
    }
    atual = fatores(s, j, false, dentro) ?? (/^[aeo](?![A-Za-zÀ-ÿ])/i.test(s.slice(j)) ? { fim: j + 1, tex: s[j], forte: false } : null);
    if (!atual) break;
    tex += ` ${op[1]} ${sinal}${atual.tex}`;
    fim = atual.fim;
    forte ||= atual.forte || op[0] !== "-" && op[0] !== "/" && op[0] !== "~" || junto;
  }
  return { fim, tex, forte };
}

/** Sinal solto entre palavras: "média quadrática >= aritmética". */
const SINAL_SOLTO = /<->|<=>|=>|->|>=|<=|!=|[≥≤≠→⇒×±]/g;
const TEX_DO_SINAL: Record<string, string> = { "→": "\\to", "⇒": "\\Rightarrow", "×": "\\times", ...Object.fromEntries(OPERADORES) };
const comSinais = (t: string) => t.replace(SINAL_SOLTO, (o) => `$${TEX_DO_SINAL[o]}$`);

/** "30-60-90", "68-95-99,7", "testes A/B": são nomes, não contas. */
const NOME_COM_SINAL = /^(?:\d+(?:[.,]\d+)?(?:-\d+(?:[.,]\d+)?)+|[A-Z]\/[A-Z])$/;

const JA_FORMATADO = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/;

export function prosaMatematica(texto: string): string {
  // Sem sinal de conta não há o que fazer: quase todos os textos param aqui.
  if (!texto || !/[\\^_=<>*≥≤≠→⇒×±√²³|Σ∫⌊≡]|[\w)]\/[\w(]|[\w)] ?\+ ?[\w(]|[\w)]-\d|\b(?:sqrt|pi|omega|theta|alpha|alfa|beta|gamma|delta|lambda|sigma|sum|int)\b/.test(texto)) return texto;
  return texto
    .split(JA_FORMATADO)
    .map((trecho, n) => {
      if (n % 2) return trecho;
      let saida = "";
      let frase = "";
      let i = 0;
      while (i < trecho.length) {
        const inicio = i === 0 || !/[A-Za-zÀ-ÿ0-9_^\\]/.test(trecho[i - 1]);
        const p = inicio && (CARACTERES[trecho[i]] || /[-+−A-Za-z0-9([{|\\.√⌊Σ∫]/.test(trecho[i])) ? conta(trecho, i) : null;
        if (p?.forte && p.fim > i && !NOME_COM_SINAL.test(trecho.slice(i, p.fim))) {
          saida += `${comSinais(frase)}$${p.tex.trim()}$`;
          frase = "";
          i = p.fim;
        } else {
          const salto = /^[A-Za-zÀ-ÿ0-9]+/.exec(trecho.slice(i))?.[0].length || 1;
          frase += trecho.slice(i, i + salto);
          i += salto;
        }
      }
      return saida + comSinais(frase);
    })
    .join("");
}

/** "Integral de x ln x (x \ln x)": os parênteses do fim repetem a conta. Fica uma só, a deles, que vem inteira. */
function semRepeticao(formatado: string): string {
  const fim = / \$\(([^$]+)\)\$$/.exec(formatado);
  if (!fim) return formatado;
  const so = (t: string) => t.replace(/\$|\s|\\,/g, "");
  const antes = formatado.slice(0, fim.index);
  const alvo = so(fim[1]);
  if (!so(antes).endsWith(alvo)) return formatado;
  let k = antes.length;
  while (so(antes.slice(k)) !== alvo) k--;
  // Se o corte caiu logo depois de um "$" que abria a conta, ele sai junto
  const texto = antes.slice(0, k);
  return `${(texto.split("$").length - 1) % 2 ? texto.slice(0, -1) : texto}$${fim[1].trim()}$`;
}

/** A frase em pedaços: conta e texto, na ordem. */
export const pedacosDaProsa = (texto: string) =>
  semRepeticao(prosaMatematica(texto))
    .split(JA_FORMATADO)
    .map((t, i) => ({ conta: i % 2 === 1, texto: i % 2 ? t.replace(/^\$+|\$+$/g, "") : t }))
    .filter((p) => p.texto);
