import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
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
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><path fill='%230b0e13' d='M0 0h32v32H0z'/><path fill='%23eef1f4' d='M7 7h4v14h7v4H7z'/><path fill='%23f5320a' d='M22 5h3v22h-3z'/></svg>",
  },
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
            {children}
          </UserProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
