/* Quem treina uma prova volta para a mesma prova: o último filtro do banco fica guardado neste navegador. */

const CHAVE = "lemmas_ultimo_filtro";

export interface UltimoFiltro {
  /** Endereço do banco já filtrado, sempre dentro de /questoes. */
  href: string;
  /** O que estava marcado: "EEAR, Álgebra". */
  nome: string;
}

export function guardarFiltro(filtro: UltimoFiltro) {
  try {
    if (filtro.nome && filtro.href.startsWith("/questoes?")) localStorage.setItem(CHAVE, JSON.stringify(filtro));
  } catch {
    // Navegador sem armazenamento: só perde o atalho
  }
}

export function filtroGuardado(): string | null {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

/** Só aceita endereço de dentro do banco: o que está no navegador pode ter sido mexido. */
export function lerFiltro(guardado: string | null): UltimoFiltro | null {
  try {
    const f = JSON.parse(guardado ?? "null");
    return typeof f?.nome === "string" && f.nome && typeof f.href === "string" && f.href.startsWith("/questoes?") ? { nome: f.nome.slice(0, 80), href: f.href } : null;
  } catch {
    return null;
  }
}
