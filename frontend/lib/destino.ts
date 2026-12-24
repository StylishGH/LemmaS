/**
 * Para onde voltar depois de entrar. Só aceita endereço deste site: o endereço
 * vem da barra do navegador, e um link malicioso não pode usar o login para levar a pessoa a outro lugar.
 */
export function destinoSeguro(bruto: string | null | undefined): string | null {
  if (!bruto?.startsWith("/")) return null;
  try {
    const base = "https://lemmas.invalid";
    const { origin, pathname, search, hash } = new URL(bruto, base);
    if (origin !== base || pathname.startsWith("//") || /^\/(login|auth|onboarding)(\/|$)/.test(pathname)) return null;
    return pathname + search + hash;
  } catch {
    return null;
  }
}

/** Onde o aluno começa depois de entrar. Não é "/": para visitante ela volta à landing, e o navegador pode ter guardado essa volta. */
export const PAINEL = "/dashboard";

/** As duas perguntas de quem acabou de chegar, sem perder a página em que a pessoa estava. */
export const irParaOnboarding = (destino: string | null) => (destino ? `/onboarding?redirectTo=${encodeURIComponent(destino)}` : "/onboarding");

/** O Google e o link do e-mail saem do site e voltam pelo /auth/callback: este cookie de 1 hora guarda onde a pessoa estava. */
export const COOKIE_VOLTA = "lemmas-volta";
