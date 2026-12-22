import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "./components/AuthCard";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <Suspense>
      <AuthCard />
    </Suspense>
  );
}
