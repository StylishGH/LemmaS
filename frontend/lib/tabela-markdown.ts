/* Tabelas que vieram da extração em markdown, muitas com a célula quebrada em várias linhas. */

export interface TabelaLida {
  cabecalho: string[] | null;
  linhas: string[][];
}
export type Pedaco = { tipo: "texto"; texto: string } | { tipo: "tabela"; tabela: TabelaLida };

const TRACOS = /^[ \t]*\|?[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|?[ \t]*$/m;
/** Guarda o lugar de uma barra que faz parte de uma conta, como em $|x|$. */
const BARRA_DA_CONTA = "\u0001";
const esconderContas = (t: string) =>
  t.replace(/\\\$|\$\$[\s\S]*?\$\$|(^|\n)\$(?=\|)|\$(?:\\[^\n]|[^$\\\n])*\$/g, (c) => (/^\n?\$$/.test(c) ? c : c.replaceAll("|", BARRA_DA_CONTA)));
const limpar = (c: string) => c.replaceAll(BARRA_DA_CONTA, "|").replace(/\s+/g, " ").trim();
/** Linha de números não é título de coluna. */
const soConta = (c: string) => !/\p{L}{2,}/u.test(c.replace(/\$[^$]*\$/g, ""));

function primeiraTabela(texto: string): { inicio: number; fim: number; tabela: TabelaLida } | null {
  const t = esconderContas(texto);
  const tracos = TRACOS.exec(t);
  if (!tracos) return null;
  const colunas = tracos[0].match(/-{2,}/g)!.length;

  // Para trás: as células do cabeçalho, contadas pelas barras
  const antes = t.slice(0, tracos.index).trimEnd();
  if (!antes.endsWith("|")) return null;
  let inicio = antes.length - 1;
  for (let i = 0; i < colunas; i++) inicio = inicio > 0 ? antes.lastIndexOf("|", inicio - 1) : -1;
  if (inicio < 0) return null;
  // Antes da primeira barra só pode haver espaço ou um cifrão solto da extração
  const comecoDaLinha = t.lastIndexOf("\n", inicio - 1) + 1;
  if (!/^\s*\$?$/.test(t.slice(comecoDaLinha, inicio))) return null;
  const topo = antes.slice(inicio + 1, -1).split("|").map(limpar);

  // Para a frente: uma linha é o número certo de células, uma barra e uma quebra de linha
  const linhas: string[][] = [];
  let fim = tracos.index + tracos[0].length;
  let resto = t.slice(fim);
  for (;;) {
    const comeco = /^[ \t]*\n[ \t]*\|/.exec(resto);
    if (!comeco) break;
    const celulas: string[] = [];
    let p = comeco[0].length;
    while (celulas.length < colunas) {
      const q = resto.indexOf("|", p);
      if (q < 0 || /\n[ \t]*\n/.test(resto.slice(p, q))) break;
      celulas.push(limpar(resto.slice(p, q)));
      p = q + 1;
    }
    if (celulas.length < colunas) return null;
    linhas.push(celulas);
    fim += p;
    resto = resto.slice(p);
  }
  const titulos = linhas.length > 0 && !topo.every(soConta);
  return { inicio: comecoDaLinha, fim, tabela: { cabecalho: titulos ? topo : null, linhas: titulos ? linhas : [topo, ...linhas] } };
}

/** Separa as tabelas do resto. O que não fecha como tabela continua texto, do jeito que veio. */
export function separarTabelas(texto: string): Pedaco[] {
  if (!texto || !texto.includes("--") || !texto.includes("|")) return [{ tipo: "texto", texto }];
  const pedacos: Pedaco[] = [];
  let resto = texto;
  for (let achada = primeiraTabela(resto); achada; achada = primeiraTabela(resto)) {
    const antes = resto.slice(0, achada.inicio);
    if (antes.trim()) pedacos.push({ tipo: "texto", texto: antes.trimEnd() });
    pedacos.push({ tipo: "tabela", tabela: achada.tabela });
    // Um cifrão solto, colado depois da última barra, é sobra da extração
    resto = resto.slice(achada.fim).replace(/^\$(?=\s|$)/, "").replace(/^\s*\n/, "");
  }
  if (resto.trim() || !pedacos.length) pedacos.push({ tipo: "texto", texto: resto });
  return pedacos;
}
