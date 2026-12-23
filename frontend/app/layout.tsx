import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import { ContadorVercel } from "@/components/ContadorVercel";
import { AvisoCookies } from "@/components/atlas/AvisoCookies";
import { Medicao } from "@/components/Medicao";
import { StudentPresenceHeartbeat } from "@/components/StudentPresenceHeartbeat";
import { ThemeProvider } from "@/components/theme-provider";
import { UserProvider } from "@/lib/use-user";
import "./globals.css";

/* Fonte variável de propósito: com pesos fixos, o Google às vezes devolve uma URL que o next/font não entende. */
const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

/* Roda antes da primeira pintura, para a tela não piscar do dia para a noite. */
// Quem bloqueia todos os cookies também bloqueia o armazenamento, e só de ler o site inteiro caía.
// Nesse caso ele passa a guardar na memória da página: tudo funciona, só não sobrevive a uma recarga.
const ARMAZENAMENTO = `["localStorage","sessionStorage"].forEach(function(n){try{var s=window[n];s.setItem("lemmas-teste","1");s.removeItem("lemmas-teste")}catch(e){var m=new Map();try{Object.defineProperty(window,n,{configurable:true,value:{getItem:function(k){return m.has(k)?m.get(k):null},setItem:function(k,v){m.set(k,String(v))},removeItem:function(k){m.delete(k)},clear:function(){m.clear()},key:function(i){return Array.from(m.keys())[i]||null},get length(){return m.size}}})}catch(e){}}});`;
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
        <script dangerouslySetInnerHTML={{ __html: ARMAZENAMENTO + TEMA_ANTES_DE_PINTAR }} />
      </head>
      <body>
        <ThemeProvider>
          <UserProvider>
            <StudentPresenceHeartbeat />
            <Medicao />
            <ContadorVercel />
            {children}
            <AvisoCookies />
          </UserProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
