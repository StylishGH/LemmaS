/**
 * Para onde voltar depois de entrar. Só aceita endereço deste site: o endereço
 * vem da barra do navegador, e um link malicioso não pode usar o login para levar a pessoa a outro lugar.
 */
export function destinoSeguro(bruto: string | null | undefined): string | null {
  if (!bruto?.startsWith("/")) return null;
  try {
    const base = "https://lemmas.invalid";
    const { origin, pathname, search, hash } = new URL(bruto, base);
    if (origin !== base || pathname.startsWith("//") || /^\/(login|auth)(\/|$)/.test(pathname)) return null;
    return pathname + search + hash;
  } catch {
    return null;
  }
}

/** O Google sai do site e volta pelo /auth/callback: este cookie de 10 minutos guarda onde a pessoa estava. */
export const COOKIE_VOLTA = "lemmas-volta";
