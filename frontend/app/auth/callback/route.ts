import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { EmailOtpType } from "@supabase/supabase-js";
import { COOKIE_VOLTA, PAINEL, destinoSeguro, irParaOnboarding } from "@/lib/destino";
import { DEFAULT_SUPABASE_URL, getSafeAnonKey } from "@/lib/supabase";

/**
 * Handler de Callback de Autenticação do Supabase para Next.js App Router.
 * Suporta:
 * 1. Fluxo OAuth / PKCE via 'code' (exchangeCodeForSession).
 * 2. Confirmação de e-mail / Magic Link via 'token_hash' e 'type' (verifyOtp).
 * 3. Botão do Google na própria página ('entrou=1'): a sessão já existe nos cookies, falta só o cadastro.
 * Atualiza o status 'verificado = 1' na tabela 'usuarios' e grava cookies SSR.
 */
function safeRedirectPath(rawNext: string | null): string {
  if (!rawNext) return "/onboarding";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/onboarding";
  }
  return trimmed;
}

const ALLOWED_FORWARDED_HOSTS = new Set([
  "lemmas.com.br",
  "www.lemmas.com.br",
  "localhost:3000",
  "127.0.0.1:3000",
]);

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeRedirectPath(searchParams.get("next"));

  const entrou = searchParams.get("entrou") === "1";

  // Link de e-mail já usado ou vencido: o Supabase volta com o motivo no endereço
  if (!code && searchParams.get("error_code") === "otp_expired") {
    return NextResponse.redirect(`${origin}/login?tab=signin&error=link_vencido`);
  }

  if (code || (token_hash && type) || entrou) {
    try {
      const cookieStore = await cookies();
      const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
      const supabaseAnonKey = getSafeAnonKey();

      const cookiesToSetList: { name: string; value: string; options: any }[] = [];

      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
              cookiesToSetList.push({ name, value, options });
            });
          },
        },
      });

      let authError: any = null;

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        authError = error;
      } else if (token_hash && type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash,
          type,
        });
        authError = error;
      } else {
        authError = (await supabase.auth.getUser()).error;
      }

      if (!authError) {
        const volta = destinoSeguro(cookieStore.get(COOKIE_VOLTA)?.value);
        let redirectPath = next === "/onboarding" ? irParaOnboarding(volta) : next;

        // Recupera o usuário autenticado para sincronizar 'verificado = 1' no banco
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.email) {
          const isGoogleUser = Boolean(
            user.app_metadata?.provider === "google" ||
            (Array.isArray(user.app_metadata?.providers) && user.app_metadata.providers.includes("google")) ||
            user.user_metadata?.email_verified === true ||
            (Array.isArray(user.identities) && user.identities.some((id: any) => id.provider === "google" || id.identity_data?.email_verified === true))
          );
          const isVerified = Boolean(user.email_confirmed_at || user.confirmed_at || isGoogleUser);

          try {
            const { data: existingUser } = await supabase
              .from("usuarios")
              .select("id, verificado, cpf, escolaridade")
              .eq("email", user.email)
              .maybeSingle();

            if (existingUser) {
              if (isVerified && existingUser.verificado !== 1) {
                await supabase
                  .from("usuarios")
                  .update({ verificado: 1 })
                  .eq("email", user.email);
              }
              if (next === "/onboarding" && (existingUser.cpf || existingUser.escolaridade)) {
                redirectPath = volta ?? PAINEL;
              }
            } else {
              const nomeUsuario =
                user.user_metadata?.full_name ||
                user.user_metadata?.name ||
                user.email.split("@")[0] ||
                "Aluno LEMMAS";

              await supabase
                .from("usuarios")
                .insert({
                  nome: nomeUsuario,
                  email: user.email,
                  senha_hash: "supabase_managed",
                  verificado: isVerified ? 1 : 0,
                });
            }
          } catch (dbSyncErr) {
            console.warn("Aviso ao sincronizar usuarios no callback:", dbSyncErr);
          }
        }

        // Redireciona com segurança respeitando proxies/load balancers se houver
        const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
        const isLocalEnv = process.env.NODE_ENV === "development";
        const isAllowedForwarded = Boolean(forwardedHost && ALLOWED_FORWARDED_HOSTS.has(forwardedHost));

        const finalUrl = isLocalEnv
          ? `${origin}${redirectPath}`
          : isAllowedForwarded
          ? `https://${forwardedHost}${redirectPath}`
          : `${origin}${redirectPath}`;

        const response = NextResponse.redirect(finalUrl);
        response.cookies.set(COOKIE_VOLTA, "", { path: "/auth", maxAge: 0 });

        // Propaga todos os cookies de sessão para o cabeçalho Set-Cookie do redirect
        cookiesToSetList.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });

        return response;
      } else {
        console.error("Erro ao autenticar no callback Supabase:", authError);
        return NextResponse.redirect(`${origin}/login?tab=signin&error=verification_failed`);
      }
    } catch (err) {
      console.error("Exceção no auth callback:", err);
      return NextResponse.redirect(`${origin}/login?error=server_error`);
    }
  }

  // Se NÃO houver code (por exemplo, Implicit Flow onde tokens vêm via fragment hash '#access_token=...'):
  // Retorna uma página HTML leve para o navegador repassar os tokens ou detectar erro sem poluir a URL
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Entrando | LemmaS</title>
  <style>
    body { display: grid; place-content: center; gap: 20px; min-height: 100vh; margin: 0; background: #0b0e13; color: #eef1f4; font: 18px/1.5 Jost, system-ui, sans-serif; }
    svg { width: 48px; }
    p { margin: 0; }
  </style>
</head>
<body>
  <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#eef1f4" d="M0 0h12v36h36v12H0z"/><circle cx="37" cy="11" r="11" fill="#ff5a36"/></svg>
  <p role="status">Entrando na sua conta…</p>
  <script>
    if (window.location.hash && window.location.hash.includes('access_token')) {
      // Se há access_token no fragment hash, repassa para o login/onboarding processar via Supabase JS
      window.location.replace('${origin}/login' + window.location.hash);
    } else {
      window.location.replace('${origin}/login?error=oauth_exchange_failed');
    }
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
