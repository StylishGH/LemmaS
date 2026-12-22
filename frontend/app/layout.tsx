import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { AvisoCookies } from "@/components/atlas/AvisoCookies";
import { Medicao } from "@/components/Medicao";
import { StudentPresenceHeartbeat } from "@/components/StudentPresenceHeartbeat";
import { ThemeProvider } from "@/components/theme-provider";
import { UserProvider } from "@/lib/use-user";
import "./globals.css";

/* Fonte variável de propósito: com pesos fixos, o Google às vezes devolve uma URL que o next/font não entende. */
const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

/* Roda antes da primeira pintura, para a tela não piscar do dia para a noite. */
const TEMA_ANTES_DE_PINTAR = `try{var t=localStorage.getItem("lemmas-theme")==="lemmas-light"?"lemmas-light":"lemmas-dark",d=document.documentElement,n=t==="lemmas-dark";d.dataset.theme=t;d.classList.toggle("dark",n);d.style.colorScheme=n?"dark":"light"}catch(e){}`;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef1f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e13" },
  ],
};

export const metadata: Metadata = {
  title: { default: "LemmaS", template: "%s | LemmaS" },
  description: "Banco de questões de matemática com uma IA que guia a sua conta sem entregar a resposta.",
  metadataBase: new URL("https://lemmas.com.br"),
  openGraph: { siteName: "LemmaS", locale: "pt_BR", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={jost.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_ANTES_DE_PINTAR }} />
      </head>
      <body>
        <Analytics />
        <ThemeProvider>
          <UserProvider>
            <StudentPresenceHeartbeat />
            <Medicao />
            {children}
            <AvisoCookies />
          </UserProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
