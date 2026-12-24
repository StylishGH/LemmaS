/**
 * Onde a fórmula em destaque pode descer de linha. Sozinho, o KaTeX quebra depois do "=", e aí
 * "dS =" fica em uma linha, a raiz em outra, e a igualdade seguinte começa no meio delas.
 *
 * Cada parte é uma afirmação ("A = B, \quad C = D" são duas). Dentro dela, cada trecho seguinte
 * começa no sinal, para a linha de baixo abrir com "= …". Nada é cortado dentro de parênteses,
 * chaves ou matriz.
 */
const RELACAO = /^(?::=|=|<|>|\\(?:approx|equiv|leq?|geq?|neq?|in|implies|iff|Rightarrow|Leftrightarrow|Longrightarrow|Longleftrightarrow)(?![a-zA-Z]))/;
const ESPACO = /^\\q?quad(?![a-zA-Z])/;

/** Chama `achou` em cada posição fora de qualquer agrupamento; ela devolve quantos caracteres pular. */
function porFora(tex: string, achou: (i: number, resto: string) => number, abre = ["{", "(", "[", "\\{", "\\begin"], fecha = ["}", ")", "]", "\\}", "\\end"]): boolean {
  let fundo = 0;
  for (let i = 0; i < tex.length; ) {
    const resto = tex.slice(i);
    if (fundo === 0) {
      const pulo = achou(i, resto);
      if (pulo) {
        i += pulo;
        continue;
      }
    }
    const c = /^(?:\\[a-zA-Z]+|\\[^a-zA-Z]|[\s\S])/.exec(resto)![0];
    i += c.length;
    if (c === "\\left" || c === "\\right") {
      // O delimitador vai junto com o comando: em \left[0, 1\right) os dois lados nem combinam
      i += /^\s*(?:\\[a-zA-Z]+|\\[^a-zA-Z]|[\s\S])/.exec(tex.slice(i))?.[0].length ?? 0;
      fundo += c === "\\left" ? 1 : -1;
    } else if (abre.includes(c)) fundo++;
    else if (fecha.includes(c)) fundo--;
    if (fundo < 0) return false;
  }
  return fundo === 0;
}

/** As afirmações separadas por \quad. Agrupamento que não fecha, como em ]a, b[, volta inteiro. */
export function partesDaFormula(tex: string): string[] {
  const partes: string[] = [];
  let de = 0;
  const fechou = porFora(tex, (i, resto) => {
    const espaco = ESPACO.exec(resto)?.[0].length ?? 0;
    if (espaco) {
      partes.push(tex.slice(de, i));
      de = i + espaco;
    }
    return espaco;
  });
  if (!fechou) return [tex.trim()];
  return [...partes, tex.slice(de)].map((p) => p.trim()).filter(Boolean);
}

/** Uma afirmação em trechos que podem descer de linha: "a", "= b", "= c". */
export function trechosDaParte(parte: string): string[] {
  const trechos: string[] = [];
  let de = 0;
  const fechou = porFora(parte, (i, resto) => {
    const sinal = RELACAO.exec(resto)?.[0].length ?? 0;
    if (sinal && parte.slice(de, i).trim() && !/\\not\s*$/.test(parte.slice(0, i))) {
      trechos.push(parte.slice(de, i));
      de = i;
    }
    return sinal;
  });
  if (!fechou) return [parte];
  // {} antes do sinal: sem nada à esquerda, o KaTeX tira o espaço em volta dele
  return [...trechos, parte.slice(de)].map((t, i) => (i ? `{}${t.trim()}` : t.trim()));
}

// O \dots olha o que vem depois para escolher a altura das reticências: não pode ter nada entre ele e o sinal
/** Conta no meio do texto: se não couber na linha, desce antes do sinal ("A" / "= 1/2"), e não depois dele. */
export function quebrarNoSinal(tex: string): string {
  let novo = "";
  let de = 0;
  const fechou = porFora(tex, (i, resto) => {
    const sinal = RELACAO.exec(resto)?.[0] ?? "";
    if (sinal && !/\\not\s*$/.test(tex.slice(0, i))) {
      novo += `${tex.slice(de, i)}${/\S/.test(tex.slice(0, i).replace(/\\displaystyle|[{}\s]/g, "")) && !/\\dots\s*$/.test(tex.slice(0, i)) ? "\\allowbreak " : ""}${sinal}\\nobreak `;
      de = i + sinal.length;
    }
    return sinal.length;
  });
  return fechou ? novo + tex.slice(de) : tex;
}

/** Fração solta em tamanho cheio: ao lado do texto, a pequena não se lê. Dentro de expoente ou raiz, fica como está. */
export function fracaoCheia(tex: string): string {
  let novo = "";
  let de = 0;
  const fechou = porFora(
    tex,
    (i, resto) => {
      if (!/^\\frac(?![a-zA-Z])/.test(resto)) return 0;
      novo += `${tex.slice(de, i)}\\dfrac`;
      de = i + 5;
      return 5;
    },
    ["{", "\\begin"],
    ["}", "\\end"],
  );
  return fechou ? novo + tex.slice(de) : tex;
}

export type Pedaco = { conta: boolean; texto: string };
const TEXTO = /^\\text\s*\{([^{}\\$]*)\}/;
/** Daqui para cima, o que está em \text é frase, e não um "se" no meio da conta. */
const FRASE = 24;

/** "\text{Um inteiro é divisível por 2 se…}": o KaTeX não desce texto de linha, e a frase saía cortada. Nula se a parte é conta. */
export function fraseDaParte(parte: string): Pedaco[] | null {
  const pedacos: Pedaco[] = [];
  let de = 0;
  const conta = (ate: number) => {
    const texto = parte.slice(de, ate).trim();
    if (texto) pedacos.push({ conta: true, texto });
  };
  // Parênteses podem ter uma frase dentro; chaves e matriz, não
  const fechou = porFora(
    parte,
    (i, resto) => {
      const t = TEXTO.exec(resto);
      if (!t) return 0;
      conta(i);
      pedacos.push({ conta: false, texto: t[1] });
      de = i + t[0].length;
      return t[0].length;
    },
    ["{", "\\{", "\\begin"],
    ["}", "\\}", "\\end"],
  );
  if (!fechou) return null;
  conta(parte.length);
  const letras = pedacos.reduce((n, p) => n + (p.conta ? 0 : p.texto.trim().length), 0);
  return letras >= FRASE ? pedacos : null;
}

/** Algumas fórmulas do banco são frase escrita como conta, sem \text: as palavras saíam coladas. Nula se for conta mesmo. */
export function fraseCrua(tex: string): string | null {
  const solto = tex.replace(/\\[a-zA-Z]+\s*\{[^{}]*\}/g, " ").replace(/\\[a-zA-Z]+/g, " ");
  const palavras = solto.match(/(?<![^\s])[A-Za-zÀ-ÿ]?[a-zà-ÿ]{3,}(?![^\s,.:;])/g) || [];
  if (palavras.length < 2 && !/[à-öø-ÿ]/.test(solto)) return null;
  return tex.replace(/\\text\s*\{([^{}]*)\}/g, "$1").replace(/\\(?:Rightarrow|implies)(?![a-zA-Z])/g, "⇒").replace(/\s+/g, " ").trim();
}
