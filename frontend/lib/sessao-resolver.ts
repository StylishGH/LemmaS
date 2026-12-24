/**
 * O que o aluno já fez num treino, num simulado ou na lousa, guardado na aba.
 * O navegador do celular recarrega a página quando a pessoa troca de aplicativo:
 * sem isto, as respostas, o relógio e o rascunho voltavam do zero.
 * Fica no sessionStorage, então some quando a aba fecha.
 */
import type { Stroke, ToolType } from "./canvas-document";
import type { Construcao } from "./geometria";

const LOUSA = "lemmas_lousa:";
const GEOMETRIA = "lemmas_geometria:";
const PROGRESSO = "lemmas_progresso";
const FERRAMENTAS: ToolType[] = ["pen", "highlighter", "stroke-eraser"];

export interface LousaGuardada {
  tracos: Stroke[];
  paginas?: number;
}

const casas = (n: number, k: number) => Math.round(n * k) / k;

/** Um traço vira [ferramenta, cor, espessura, [x, y, pressão, x, y, pressão…]]: ocupa um quarto do objeto original. */
export function empacotarLousa({ tracos, paginas }: LousaGuardada): string {
  return JSON.stringify({
    p: paginas,
    t: tracos.map((t) => [t.tool, t.color, t.baseWidth, t.points.flatMap((p) => [casas(p.x, 10), casas(p.y, 10), casas(p.pressure, 100)])]),
  });
}

export function desempacotarLousa(texto: string | null): LousaGuardada | null {
  if (!texto) return null;
  try {
    const { p, t } = JSON.parse(texto);
    if (!Array.isArray(t)) return null;
    const tracos: Stroke[] = [];
    t.forEach((linha: unknown, i: number) => {
      if (!Array.isArray(linha)) return;
      const [tool, color, baseWidth, n] = linha;
      if (!FERRAMENTAS.includes(tool) || typeof color !== "string" || typeof baseWidth !== "number") return;
      if (!Array.isArray(n) || n.length < 3 || n.length % 3 || !n.every(Number.isFinite)) return;
      const points = [];
      for (let k = 0; k < n.length; k += 3) points.push({ x: n[k], y: n[k + 1], pressure: n[k + 2] });
      tracos.push({ id: `guardado-${i}`, tool, color, baseWidth, points });
    });
    return tracos.length ? { tracos, paginas: Number.isInteger(p) ? p : undefined } : null;
  } catch {
    return null;
  }
}

const daAba = () => (typeof window === "undefined" ? null : window.sessionStorage);
const chaveLousa = (sessao: string, questao: number) => `${LOUSA}${sessao}:${questao}`;

export function lerLousa(sessao: string, questao: number | undefined): LousaGuardada | null {
  try {
    return questao === undefined ? null : desempacotarLousa(daAba()?.getItem(chaveLousa(sessao, questao)) ?? null);
  } catch {
    return null;
  }
}

export function guardarLousa(sessao: string, questao: number, lousa: LousaGuardada) {
  const aba = daAba();
  if (!aba) return;
  const chave = chaveLousa(sessao, questao);
  try {
    if (!lousa.tracos.length) return aba.removeItem(chave);
    const texto = empacotarLousa(lousa);
    try {
      aba.setItem(chave, texto);
    } catch {
      // Encheu: solta os rascunhos de outras sessões e tenta mais uma vez
      for (const k of Object.keys(aba)) if (k.startsWith(LOUSA) && !k.startsWith(`${LOUSA}${sessao}:`)) aba.removeItem(k);
      aba.setItem(chave, texto);
    }
  } catch {
    // Sem espaço ou sem permissão: o desenho segue na tela, só não sobrevive a uma recarga
  }
}

/** A construção do quadro de geometria. Cada passo só pode depender dos que vieram antes. */
export function lerGeometria(sessao: string, questao: number | undefined): Construcao {
  try {
    const lista = questao === undefined ? null : JSON.parse(daAba()?.getItem(`${GEOMETRIA}${sessao}:${questao}`) ?? "null");
    if (!Array.isArray(lista)) return [];
    const vistos = new Set<string>();
    const inteira = lista.every((p) => {
      const serve = typeof p?.id === "string" && typeof p.tipo === "string" && Array.isArray(p.de) && p.de.every((d: string) => vistos.has(d));
      vistos.add(p?.id);
      return serve;
    });
    return inteira ? lista : [];
  } catch {
    return [];
  }
}

export function guardarGeometria(sessao: string, questao: number, construcao: Construcao) {
  try {
    const chave = `${GEOMETRIA}${sessao}:${questao}`;
    if (construcao.length) daAba()?.setItem(chave, JSON.stringify(construcao));
    else daAba()?.removeItem(chave);
  } catch {
    // Mesmo caso da lousa: a figura segue na tela
  }
}

/** Só existe um progresso por vez: o da última sessão aberta nesta aba. */
export function lerProgresso<T>(sessao: string): T | null {
  try {
    const guardado = JSON.parse(daAba()?.getItem(PROGRESSO) ?? "null");
    return guardado?.sessao === sessao ? (guardado.dados as T) : null;
  } catch {
    return null;
  }
}

export function guardarProgresso(sessao: string, dados: unknown) {
  try {
    daAba()?.setItem(PROGRESSO, JSON.stringify({ sessao, dados }));
  } catch {
    // Mesmo caso da lousa: a sessão continua na memória da página
  }
}
