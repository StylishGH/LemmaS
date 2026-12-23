/** Uma resposta curta lida como conta. `casas`: quantas casas decimais foram escritas; infinito quando o valor é exato. */
interface Leitura {
  valores: number[];
  letras: string;
  nome: string;
  unidade: string;
  casas: number;
}

const PONTOS = [1, 2, 3, 4];
const PEDACO = /\s*(?:(\d{1,3}(?:\.\d{3})+(?!\d)(?:,\d+)?|\d+(?:[.,]\d+)?)|\\(sqrt|[dt]?frac|pi|cdot|times|div|left|right)|([a-zA-Z])(?![a-zA-Z])|([-+*/^(){}[\]·×÷√∛®π]))/y;
/** Letra sozinha só é unidade depois de número ou de espaço: em "(a + 1)h" o h entra na conta. */
const UNIDADE = /^(.*[\d)}π])\s*(%|º|°|[mcdk]m|ml|[mk]g|min|reais|graus|(?<=[\d\s])[mlgsh]|[a-zA-Z]{1,3}\/[a-zA-Z]{1,3})(?:\s*\^?\{?([23²³])\}?)?$/i;

/** "D", "(d)", "letra D", "D) 60". Não vale a letra de uma conta, como em "e + 1", nem a de uma frase, como em "A soma". */
const letraDe = (texto: string) => {
  const m = /^(?:(?:letra|alternativa|item|op[cç][aã]o)\s*\(?([A-E])\b|\(?([A-E])(?:\)|[.:]\s|$))/i.exec(texto);
  return (m?.[1] ?? m?.[2])?.toUpperCase() ?? null;
};

const semTex = (texto: string) =>
  texto
    .replace(/R\\?\$\s*(?=\d)/g, "")
    .replace(/\$/g, "")
    .replace(/\\(?:text|mathrm|textbf|mathbf)\s*\{([^}]*)\}/g, " $1 ")
    .replace(/\\%/g, "%")
    .replace(/\\pi(?![a-zA-Z])/g, "π")
    .replace(/\\[,;:! ]/g, " ")
    .replace(/\{,\}/g, ",")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.$/, "");

/** 1.500 e 1.331,00. Só com um ponto e três casas há duas leituras possíveis. */
const temMilhar = (numero: string, pontoSeparaMilhar: boolean) => /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(numero) && (pontoSeparaMilhar || !/^\d{1,3}\.\d{3}$/.test(numero));

/** Calcula a conta com cada letra valendo um número qualquer. Estoura quando há algo que ela não entende. */
function calcular(texto: string, ponto: number, pontoSeparaMilhar: boolean): number {
  const pedacos: string[] = [];
  PEDACO.lastIndex = 0;
  while (PEDACO.lastIndex < texto.length) {
    const m = PEDACO.exec(texto);
    if (!m) throw new SyntaxError(texto);
    if (m[2] !== "left" && m[2] !== "right") pedacos.push(m[1] ?? m[2] ?? m[3] ?? m[4]);
  }
  let i = 0;
  const come = (p: string) => pedacos[i] === p && ++i > 0;
  const exige = (p: string) => {
    if (!come(p)) throw new SyntaxError(p);
  };
  const raiz = (x: number, n: number) => (x < 0 && n % 2 === 1 ? -((-x) ** (1 / n)) : x ** (1 / n));

  const atomo = (): number => {
    const p = pedacos[i++] ?? "";
    if (/^\d/.test(p)) return Number((temMilhar(p, pontoSeparaMilhar) ? p.replace(/\./g, "") : p).replace(",", "."));
    if (p === "(" || p === "{") {
      const x = soma();
      exige(p === "(" ? ")" : "}");
      return x;
    }
    if (p === "pi" || p === "π") return Math.PI;
    if (p.endsWith("frac")) return atomo() / atomo();
    if (p === "sqrt" || p === "√" || p === "∛" || p === "®") {
      let n = p === "∛" ? 3 : 2;
      if (p === "sqrt" && come("[")) {
        n = soma();
        exige("]");
      }
      const grupo = pedacos[i] === "(" || pedacos[i] === "{";
      const x = raiz(atomo(), n);
      // "raiz de 2/2" e "√2x" podem ser duas contas diferentes
      if (!grupo && (abreAtomo() || (p === "®" && /^[/÷^]$/.test(pedacos[i] ?? "")))) throw new SyntaxError("ambíguo");
      return x;
    }
    if (/^[a-zA-Z]$/.test(p)) return 0.5 + 3 * Math.sin(p.charCodeAt(0) * 12.9898 + ponto * 78.233);
    throw new SyntaxError(p);
  };
  const abreAtomo = () => /^(?:[({√∛®πa-zA-Z]|[dt]?frac|sqrt|pi)$/.test(pedacos[i] ?? "") && !/^(?:cdot|times|div)$/.test(pedacos[i]);
  const potencia = (): number => {
    const base = atomo();
    if (!come("^")) return base;
    return base ** (come("-") ? -atomo() : atomo());
  };
  const sinal = (): number => (come("-") ? -sinal() : potencia());
  const produto = (): number => {
    let x = sinal();
    for (let dividiu = false; ; ) {
      if (come("*") || come("·") || come("×") || come("cdot") || come("times")) x *= sinal();
      else if (come("/") || come("÷") || come("div")) {
        x /= sinal();
        dividiu = true;
      } else if (abreAtomo()) {
        // "1/2x" pode ser duas contas diferentes
        if (dividiu) throw new SyntaxError("ambíguo");
        x *= potencia();
      } else return x;
    }
  };
  const soma = (): number => {
    let x = produto();
    for (;;) {
      if (come("+")) x += produto();
      else if (come("-")) x -= produto();
      else return x;
    }
  };

  const total = soma();
  if (i < pedacos.length) throw new SyntaxError(pedacos[i]);
  return total;
}

function ler(texto: string, pontoSeparaMilhar: boolean): Leitura | null {
  const [, nome = "", semNome] = /^(?:([a-zA-Z])\s*=\s*)?(.*)$/.exec(texto) ?? [, "", texto];
  const [, antes, unidade, expoente = ""] = UNIDADE.exec(semNome) ?? [, semNome, ""];
  // Não são contas: "2 e 3" (duas respostas), "(2,3)" (um ponto), "V - F - V" (certo ou errado) e "2 - 3" (um intervalo)
  if (/\s(?:e|ou)\s|\(\s*-?\d+,\d+\s*\)|^[\sVF()-]+$|^\s*\d+(?:\s*-\s*\d+)+\s*$/i.test(antes)) return null;
  const conta = antes
    .replace(/raiz c[uú]bica (?:de )?/gi, "∛")
    .replace(/raiz (?:quadrada )?(?:de )?/gi, "®")
    .replace(/(?<![\\a-zA-Z])sqrt/gi, "√")
    .replace(/(?<![\\a-zA-Z])pi(?![a-zA-Z])/gi, "π")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/\*\*/g, "^");
  try {
    const numero = /^-?(\d[\d.,]*)$/.exec(conta.trim())?.[1];
    const casas = !numero ? Infinity : ((temMilhar(numero, pontoSeparaMilhar) ? /,(\d+)$/ : /[.,](\d+)$/).exec(numero)?.[1].length ?? 0);
    return {
      valores: PONTOS.map((p) => calcular(conta, p, pontoSeparaMilhar)),
      letras: [...new Set(conta.replace(/\\[a-z]+/g, "").match(/[a-zA-Z]/g))].sort().join(""),
      nome: nome.toLowerCase(),
      unidade: unidade.toLowerCase() + expoente.replace("²", "2").replace("³", "3"),
      casas,
    };
  } catch {
    return null;
  }
}

function comparar(a: Leitura | null, b: Leitura | null): boolean | null {
  if (!a || !b || a.letras !== b.letras || (a.nome && b.nome && a.nome !== b.nome)) return null;
  // Unidade diferente pode ser só outra escala, como 2 cm e 20 mm
  if (a.unidade && b.unidade && a.unidade !== b.unidade) return null;
  const pares = a.valores.map((x, i) => [x, b.valores[i]]).filter((p) => p.some(Number.isFinite));
  if (!pares.length || !pares.flat().every(Number.isFinite)) return null;
  const iguais = pares.every(([x, y]) => Math.abs(x - y) <= 1e-9 * Math.max(Math.abs(x), Math.abs(y)));
  if (iguais) return true;
  // Raiz de 2 ao quadrado menos 2 dá quase zero no computador, e não zero
  if (pares.some(([x, y]) => (x === 0 || y === 0) && Math.abs(x + y) < 1e-12)) return null;
  // i não é uma letra qualquer: i² vale -1
  if (a.letras.includes("i")) return null;
  if (a.letras) return false;
  const [[x, y]] = pares;
  // 25% e 0,25, ou 2 m e 200: pode ser a mesma medida
  const escala = Math.log10(Math.abs(x / y));
  if (a.unidade !== b.unidade && Math.abs(escala - Math.round(escala)) < 1e-9) return null;
  // 0,33 e 1/3: pode ser só arredondamento
  return a.casas !== b.casas && Math.abs(x - y) < 0.999 * 10 ** -Math.min(a.casas, b.casas) ? null : false;
}

/** As duas respostas valem o mesmo? Nulo quando a conta não basta para saber. */
export function mesmaResposta(uma: string, outra: string): boolean | null {
  const [a, b] = [semTex(uma), semTex(outra)];
  if (!a || !b) return null;
  if (a.toLowerCase() === b.toLowerCase()) return true;
  const [la, lb] = [letraDe(a), letraDe(b)];
  if (la && lb) return la === lb;
  const pelaVirgula = comparar(ler(a, true), ler(b, true));
  // "1.500" costuma ser mil e quinhentos, mas "3.141" pode ter vindo de uma calculadora
  if (pelaVirgula === false && comparar(ler(a, false), ler(b, false)) !== false) return null;
  return pelaVirgula;
}
