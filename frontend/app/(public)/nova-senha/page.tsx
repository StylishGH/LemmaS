import type { Metadata } from "next";
import { NovaSenha } from "./NovaSenha";

export const metadata: Metadata = { title: "Criar senha nova", robots: { index: false }, referrer: "no-referrer" };

export default function NovaSenhaPage() {
  return <NovaSenha />;
}
