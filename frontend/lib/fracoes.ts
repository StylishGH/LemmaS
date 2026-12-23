/**
 * O banco guarda muita divisão com barra: "1/x", "(n+1)/2". O KaTeX desenha essa barra ao pé da letra.
 * Aqui, só na hora de mostrar a fórmula em destaque, ela vira fração em pé. O dado original não muda.
 *
 * Expoente, índice e o que já está dentro de \frac ficam com a barra, como nos livros. Se a conta der
 * margem a duas leituras ("1/2x"), a fórmula volta inteira como veio.
 */

type Tipo = "fator" | "funcao" | "grupo" | "separa" | "espaco" | "barra";
interface Item {
  tipo: Tipo;
  tex: string;
  /** Só em "(…)" sem expoente: o que sobra quando os parênteses ficam dispensados. */
  miolo?: string;
  /** Uma letra só, que pode ser o nome de uma função: P(B), f'(x). */
  nome?: boolean;
}

class Ambigua extends Error {}

const FUNCAO = /^\\(?:ln|log|exp|sin|cos|tan|cot|sec|csc|sen|tg|sinh|cosh|tanh|arcsin|arccos|arctan|arg|det|dim|ker|gcd|max|min)$/;
/** Símbolos que são um fator da conta. O que não está aqui (=, +, \cdot, \int, \implies…) separa um termo do outro. */
const LETRA =
  /^\\(?:alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Sigma|Phi|Psi|Omega|infty|ell|partial|nabla)$/;
const COM_ACENTO = /^\\(?:bar|vec|hat|tilde|dot|ddot|overline|widehat|mathbb|mathcal|mathbf)$/;
const FECHA: Record<string, string> = { "(": ")", "[": "]", "\\{": "\\}", "\\lceil": "\\rceil", "\\lfloor": "\\rfloor", "|": "|" };

/** Comando, espaço explícito ou um caractere, a partir de i. */
const simbolo = (s: string, i: number) => /^(?:\\[a-zA-Z]+|\\[^a-zA-Z]|[\s\S])/u.exec(s.slice(i))?.[0] ?? "";

/** Posição logo depois da chave que fecha a de s[i]. */
function depoisDaChave(s: string, i: number): number {
  let n = 0;
  for (let k = i; k < s.length; k++) {
    if (s[k] === "\\") k++;
    else if (s[k] === "{") n++;
    else if (s[k] === "}" && --n === 0) return k + 1;
  }
  throw new Ambigua();
}

/** O argumento de um comando: "{…}" ou o próximo símbolo, como em \bar x. */
function argumento(s: string, i: number): number {
  while (s[i] === " ") i++;
  if (s[i] === "{") return depoisDaChave(s, i);
  const c = simbolo(s, i);
  if (!c) throw new Ambigua();
  return i + c.length;
}

/** Expoentes, índices, linhas, fatorial e grau que vêm colados. */
function enfeites(s: string, i: number): number {
  for (;;) {
    if (s[i] === "^" || s[i] === "_") i = argumento(s, i + 1);
    else if (s[i] === "'" || s[i] === "°" || (s[i] === "!" && s[i + 1] !== "=")) i++;
    else return i;
  }
}

/** Onde fecha o delimitador aberto antes de i, pulando os de dentro. */
function procurarFecho(s: string, i: number, abre: string): number {
  const fecha = FECHA[abre];
  let n = 1;
  while (i < s.length) {
    if (s[i] === "{") {
      i = depoisDaChave(s, i);
      continue;
    }
    const c = simbolo(s, i);
    if (c === fecha && --n === 0) return i;
    if (c === abre && abre !== "|") n++;
    i += c.length;
  }
  return -1;
}

function ler(s: string): Item[] {
  const itens: Item[] = [];
  let i = 0;
  const anterior = () => itens.findLast((x) => x.tipo !== "espaco")?.tipo;
  const poe = (tipo: Tipo, de: number, ate: number, mais?: Partial<Item>) => {
    itens.push({ tipo, tex: s.slice(de, ate), ...mais });
    i = ate;
  };

  while (i < s.length) {
    const de = i;
    const c = simbolo(s, i);
    const fim = i + c.length;
    const comecaTermo = [undefined, "separa", "barra", "funcao"].includes(anterior());

    if (/^\s$/.test(c)) poe("espaco", de, fim);
    else if (c === "/") poe("barra", de, fim);
    else if (c === "\\begin" || c === "&") throw new Ambigua();
    else if (c === "\\left") {
      // \left( … \right): já tem tamanho próprio, só o miolo muda
      const abre = simbolo(s, fim);
      const re = /\\(left|right)(?![a-zA-Z])/g;
      re.lastIndex = de;
      let n = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(s)) && (n += m[1] === "left" ? 1 : -1) > 0);
      if (!m) throw new Ambigua();
      const fecho = m.index + 6;
      const depois = fecho + simbolo(s, fecho).length;
      const ate = enfeites(s, depois);
      poe("grupo", de, ate, { tex: `\\left${abre}${montar(s.slice(fim + abre.length, m.index))}\\right${s.slice(fecho, depois)}${s.slice(depois, ate)}` });
    } else if (FECHA[c] && (c !== "|" || comecaTermo) && procurarFecho(s, fim, c) > 0) {
      const fecho = procurarFecho(s, fim, c);
      const dentro = s.slice(fim, fecho);
      const novo = montar(dentro);
      const depois = fecho + FECHA[c].length;
      const ate = enfeites(s, depois);
      const mudou = novo !== dentro;
      const fechado = `${mudou ? "\\left" : ""}${c}${novo}${mudou ? "\\right" : ""}${FECHA[c]}`;
      poe("grupo", de, ate, { tex: fechado + s.slice(depois, ate), miolo: c === "(" && ate === depois ? novo : undefined });
    } else if (c === "{") poe("fator", de, enfeites(s, depoisDaChave(s, i)));
    else if (/^\\[dt]?frac$/.test(c)) poe("fator", de, enfeites(s, argumento(s, argumento(s, fim))));
    else if (c === "\\sqrt") poe("fator", de, enfeites(s, argumento(s, s[fim] === "[" ? s.indexOf("]", fim) + 1 : fim)));
    else if (c === "\\operatorname") poe("funcao", de, enfeites(s, argumento(s, fim)));
    else if (COM_ACENTO.test(c)) poe("fator", de, enfeites(s, argumento(s, fim)));
    else if (FUNCAO.test(c)) poe("funcao", de, enfeites(s, fim));
    else if (LETRA.test(c)) poe("fator", de, enfeites(s, fim));
    else if (/^\d$/.test(c)) poe("fator", de, enfeites(s, de + /^\d+(?:(?:\{,\}|\.)\d+)?/.exec(s.slice(de))![0].length));
    else if (/^[\p{L}∞]$/u.test(c)) poe("fator", de, enfeites(s, fim), { nome: true });
    else if (/^\\(?:text|mathrm|pmod)$/.test(c)) poe("separa", de, argumento(s, fim));
    // O resto é operador, relação, vírgula ou somatório; os limites dele vão junto
    else poe("separa", de, enfeites(s, fim));
  }
  return itens;
}

/** O que fica embaixo da barra: um fator só, uma função com o argumento, ou P(B). */
function denominador(itens: Item[], i: number): [Item[], number] {
  while (itens[i]?.tipo === "espaco") i++;
  const de = i;
  const a = itens[i++];
  if (!a || a.tipo === "separa" || a.tipo === "barra") throw new Ambigua();
  if (a.tipo === "funcao") {
    while (itens[i]?.tipo === "espaco") i++;
    if (itens[i]?.tipo === "grupo") i++;
    else while (itens[i]?.tipo === "fator") i++;
  } else if (a.nome && itens[i]?.tipo === "grupo" && /^[fgFPE]/.test(a.tex)) i++;
  const parte = itens.slice(de, i);
  // "1/2x" ou "1/a (b+c)": não dá para saber o que está embaixo
  const depois = itens.slice(i).find((x) => x.tipo !== "espaco")?.tipo;
  if (depois && depois !== "separa" && depois !== "barra") throw new Ambigua();
  return [parte, i];
}

const semParenteses = (itens: Item[]) => (itens.length === 1 && itens[0].miolo !== undefined ? itens[0].miolo : itens.map((x) => x.tex).join("")).trim();

function montar(s: string): string {
  const itens = ler(s);
  const pronto: Item[] = [];
  for (let i = 0; i < itens.length; i++) {
    if (itens[i].tipo !== "barra") {
      pronto.push(itens[i]);
      continue;
    }
    while (pronto.at(-1)?.tipo === "espaco") pronto.pop();
    let de = pronto.length;
    while (de > 0 && pronto[de - 1].tipo !== "separa") de--;
    while (pronto[de]?.tipo === "espaco") de++;
    const cima = pronto.splice(de);
    if (!cima.length) throw new Ambigua();
    const [baixo, ate] = denominador(itens, i + 1);
    pronto.push({ tipo: "fator", tex: `\\frac{${semParenteses(cima)}}{${semParenteses(baixo)}}` });
    i = ate - 1;
  }
  return pronto.map((x) => x.tex).join("");
}

/** "\int 1/(1+x^2) \, dx" → "\int \frac{1}{1+x^2} \, dx". Recebe LaTeX puro, sem os cifrões. */
export function fracoes(latex: string): string {
  if (!latex.includes("/")) return latex;
  try {
    return montar(latex);
  } catch (e) {
    if (e instanceof Ambigua) return latex;
    throw e;
  }
}
