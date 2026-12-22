"use client";

import React, { useState, useEffect } from "react";
import { useUserProfile } from "@/lib/use-user";

export default function EmailVerificationBanner() {
  const { 
    profile, 
    isAuthenticated, 
    refresh, 
    reenviarEmailVerificacao 
  } = useUserProfile();

  const [dismissed, setDismissed] = useState(false);
  const [loadingReenvio, setLoadingReenvio] = useState(false);
  const [loadingRefresh, setLoadingRefresh] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);

  // Checa sessionStorage para não insistir repetidamente na mesma sessão se dispensado
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isDismissed = sessionStorage.getItem("lemmas_email_banner_dismissed");
      if (isDismissed === "true") {
        setDismissed(true);
      }
    }
  }, []);

  // Se não estiver autenticado, for visitante ou o email já estiver verificado, não renderiza
  if (!isAuthenticated || profile.isGuest || profile.emailVerificado || !profile.email || dismissed) {
    return null;
  }

  const handleDispensar = () => {
    setDismissed(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("lemmas_email_banner_dismissed", "true");
    }
  };

  const handleReenviar = async () => {
    setMensagemErro(null);
    setMensagemSucesso(null);
    setLoadingReenvio(true);
    try {
      const res = await reenviarEmailVerificacao();
      if (res.success) {
        setMensagemSucesso("Link de ativação reenviado para " + profile.email + "! Basta clicar nele na sua caixa de entrada.");
      } else {
        setMensagemErro(res.error || "Não foi possível reenviar agora.");
      }
    } catch {
      setMensagemErro("Erro ao solicitar reenvio. Tente novamente em instantes.");
    } finally {
      setLoadingReenvio(false);
    }
  };

  const handleAtualizarStatus = async () => {
    setMensagemErro(null);
    setMensagemSucesso(null);
    setLoadingRefresh(true);
    try {
      const updatedProfile = await refresh();
      // O hook recalcula profile.emailVerificado e sincroniza verificado=1
      if (updatedProfile?.emailVerificado) {
        setMensagemSucesso("E-mail verificado com sucesso! Conta 100% ativa.");
      } else {
        setMensagemErro("Ainda não detectamos a confirmação. Clique no link que enviamos para o seu e-mail.");
      }
    } catch {
      setMensagemErro("Falha ao checar status. Tente novamente.");
    } finally {
      setLoadingRefresh(false);
    }
  };

  return (
    <section aria-label="Confirmação de e-mail" className="border-b border-linha bg-leve">
      <div className="flex flex-wrap items-center gap-x-7 gap-y-1 px-(--respiro) py-2">
        <p className="min-w-0 flex-[1_1_420px]">
          <b>Falta confirmar seu e-mail.</b> Mandamos um link para <span className="break-all">{profile.email}</span>.
        </p>
        <button type="button" onClick={handleAtualizarStatus} disabled={loadingRefresh} className="at-texto">
          {loadingRefresh ? "Conferindo" : "Já cliquei no link"}
        </button>
        <button type="button" onClick={handleReenviar} disabled={loadingReenvio} className="at-texto">
          {loadingReenvio ? "Reenviando" : "Mandar de novo"}
        </button>
        <button type="button" onClick={handleDispensar} className="at-texto">
          Agora não
        </button>
        {(mensagemSucesso || mensagemErro) && (
          <p role="status" className={`w-full pb-1 ${mensagemErro ? "text-traco-texto" : ""}`}>
            {mensagemErro || mensagemSucesso}
          </p>
        )}
      </div>
    </section>
  );
}
