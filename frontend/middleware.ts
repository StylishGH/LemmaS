import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { PAINEL, destinoSeguro } from "@/lib/destino";
import { DEFAULT_SUPABASE_URL, getSafeAnonKey } from "@/lib/supabase";

export async function middleware(request: NextRequest) {
  // Redirecionamento do endereço antigo para o domínio novo, antes de
  // qualquer trabalho de sessão: quem entrar por lemmas-ochre.vercel.app
  // vai para lemmas.com.br mantendo caminho e query, com 308 permanente.
  // A regra do next.config.ts cobre as rotas fora do matcher (api etc.);
  // esta cobre as páginas. O host muda, então não há loop.
  if (request.nextUrl.hostname === "lemmas-ochre.vercel.app") {
    const url = request.nextUrl.clone();
    url.hostname = "lemmas.com.br";
    url.protocol = "https:";
    return NextResponse.redirect(url, 308);
  }

  // Proteção contra cookies inflados que excedem o limite de 32KB de headers do Vercel
  const allCookies = request.cookies.getAll();
  const totalCookieSize = allCookies.reduce((acc, c) => acc + c.name.length + c.value.length, 0);

  if (totalCookieSize > 14000) {
    const cleanResponse = NextResponse.next();
    allCookies.forEach((c) => {
      if (c.name.includes("auth-token") || c.name.startsWith("sb-")) {
        cleanResponse.cookies.delete(c.name);
      }
    });
    return cleanResponse;
  }

  // Sem cookie de sessão do Supabase, evita a ida à rede do auth.getUser()
  const temCookieAuth = allCookies.some(
    (c) => c.name.startsWith("sb-") || c.name.includes("auth-token")
  );
  if (!temCookieAuth) {
    if (request.nextUrl.pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/landing";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
  const supabaseAnonKey = getSafeAnonKey();

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Atualiza e valida a sessão do usuário de forma segura
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Se usuário já autenticado tentar acessar /login ou /register, redireciona para dashboard
  const authPaths = ["/login", "/register"];
  const isAuthPath = authPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path)
  );

  if (isAuthPath && user) {
    const url = new URL(destinoSeguro(request.nextUrl.searchParams.get("redirectTo")) ?? PAINEL, request.url);
    const redirectResponse = NextResponse.redirect(url);

    // É obrigatório copiar os cookies atualizados caso haja refresh de token
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value);
    });

    return redirectResponse;
  }

  // Visitante sem sessão que cai na raiz vai para a landing explicativa.
  // Usuário logado mantém o comportamento atual da raiz (dashboard de
  // exploração). O clone preserva a query string (ex.: UTM), então a
  // origem do tráfego não se perde no redirect.
  if (request.nextUrl.pathname === "/" && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/landing";
    const redirectResponse = NextResponse.redirect(url);

    // É obrigatório copiar os cookies atualizados caso haja refresh de token
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value);
    });

    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes (handled separately)
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|opengraph-image.png|robots.txt|sitemap.xml|public|api).*)",
  ],
};