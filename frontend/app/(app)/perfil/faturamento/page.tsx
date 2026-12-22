"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  validarCPF,
  formatarCPF,
  formatarTelefone,
  formatarCEP,
  formatarDataNascimento,
  ESTADOS_BRASIL,
} from "@/lib/validation";
import { createClient } from "@/lib/supabase";
import { useUserProfile } from "@/lib/use-user";
import s from "@/components/atlas/perfil/perfil.module.css";

export default function FaturamentoPage() {
  const supabase = createClient();
  const { profile, saveProfile, isAuthenticated, loading } = useUserProfile();

  // Identificação Civil e Fiscal
  const [cpf, setCpf] = useState("");
  const [cpfValido, setCpfValido] = useState<boolean | null>(null);
  const [telefone, setTelefone] = useState("");
  const [optInNotificacoes, setOptInNotificacoes] = useState(false);
  const [dataNascimento, setDataNascimento] = useState("");

  // Endereço e Logradouro
  const [cep, setCep] = useState("");
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [cepMensagem, setCepMensagem] = useState<string | null>(null);
  const [logradouro, setLogradouro] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [estadoUf, setEstadoUf] = useState("RJ");

  // Estados de salvamento
  const [salvando, setSalvando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Carrega dados persistidos do Supabase (via profile) e fallback local
  useEffect(() => {
    if (profile) {
      if (profile.cpf) {
        const fmt = formatarCPF(profile.cpf);
        setCpf(fmt);
        setCpfValido(validarCPF(profile.cpf));
      }
      if (profile.celular) setTelefone(formatarTelefone(profile.celular));
      if (profile.cep) setCep(formatarCEP(profile.cep));
      if (profile.logradouro) setLogradouro(profile.logradouro);
      if (profile.numero) setNumero(profile.numero);
      if (profile.complemento) setComplemento(profile.complemento);
      if (profile.bairro) setBairro(profile.bairro);
      if (profile.cidade) setCidade(profile.cidade);
      if (profile.estado) setEstadoUf(profile.estado);
      if (profile.dataNascimento) setDataNascimento(profile.dataNascimento);
      if (typeof profile.optInNotificacoes === "boolean") setOptInNotificacoes(profile.optInNotificacoes);
    }

    if (typeof window !== "undefined") {
      const salvo = localStorage.getItem("lemmas_dados_faturamento");
      if (salvo) {
        try {
          const d = JSON.parse(salvo);
          setCpf((prev) => prev || (d.cpf ? formatarCPF(d.cpf) : ""));
          if (d.cpf && !cpfValido) setCpfValido(validarCPF(d.cpf));
          setTelefone((prev) => prev || (d.telefone ? formatarTelefone(d.telefone) : ""));
          if (typeof d.optInNotificacoes === "boolean") {
            setOptInNotificacoes((prev) => (profile.optInNotificacoes !== undefined ? profile.optInNotificacoes : d.optInNotificacoes));
          }
          setDataNascimento((prev) => prev || d.dataNascimento || "");
          setCep((prev) => prev || (d.cep ? formatarCEP(d.cep) : ""));
          setLogradouro((prev) => prev || d.logradouro || "");
          setNumero((prev) => prev || d.numero || "");
          setComplemento((prev) => prev || d.complemento || "");
          setBairro((prev) => prev || d.bairro || "");
          setCidade((prev) => prev || d.cidade || "");
          setEstadoUf((prev) => prev || d.estadoUf || "RJ");
        } catch {
          // Ignora erro de JSON
        }
      }
    }
  }, [profile]);

  // Manipulador de CPF com máscara e validação
  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatado = formatarCPF(e.target.value);
    setCpf(formatado);
    const limpo = formatado.replace(/\D/g, "");
    if (limpo.length === 11) {
      setCpfValido(validarCPF(limpo));
    } else {
      setCpfValido(null);
    }
  };

  // Manipulador de Telefone
  const handleTelefoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTelefone(formatarTelefone(e.target.value));
  };

  // Manipulador de Nascimento
  const handleNascimentoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDataNascimento(formatarDataNascimento(e.target.value));
  };

  // Consulta automática ViaCEP ao digitar 8 dígitos
  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatado = formatarCEP(e.target.value);
    setCep(formatado);
    const limpo = formatado.replace(/\D/g, "");

    if (limpo.length === 8) {
      setBuscandoCep(true);
      setCepMensagem(null);
      try {
        const res = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
        const data = await res.json();

        if (data.erro) {
          setCepMensagem("Não achamos esse CEP. Escreva o endereço.");
        } else {
          setLogradouro(data.logradouro || "");
          setBairro(data.bairro || "");
          setCidade(data.localidade || "");
          if (data.uf) setEstadoUf(data.uf);
          setCepMensagem("Endereço preenchido pelo CEP. Falta o número.");
        }
      } catch {
        setCepMensagem("Não deu para buscar o CEP. Escreva o endereço.");
      } finally {
        setBuscandoCep(false);
      }
    } else {
      setCepMensagem(null);
    }
  };

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setSucesso(false);

    // Validações obrigatórias
    const limpoCpf = cpf.replace(/\D/g, "");
    if (!limpoCpf || !validarCPF(limpoCpf)) {
      setErro("Esse CPF não fecha. Confira os números.");
      return;
    }

    const limpoCep = cep.replace(/\D/g, "");
    if (limpoCep.length !== 8) {
      setErro("O CEP tem 8 números. Confira o que você digitou.");
      return;
    }

    if (!logradouro.trim() || !numero.trim() || !cidade.trim()) {
      setErro("Faltou preencher rua, número ou cidade.");
      return;
    }

    setSalvando(true);
    const limpoTelefone = telefone.replace(/\D/g, "");

    const dados = {
      cpf,
      cpf_limpo: limpoCpf,
      telefone,
      opt_in_notificacoes: optInNotificacoes,
      data_nascimento: dataNascimento,
      cep,
      logradouro,
      numero,
      complemento,
      bairro,
      cidade,
      estado_uf: estadoUf,
      atualizado_em: new Date().toISOString(),
    };

    if (typeof window !== "undefined") {
      localStorage.setItem("lemmas_dados_faturamento", JSON.stringify(dados));
    }

    try {
      await saveProfile({
        cpf: limpoCpf,
        celular: limpoTelefone,
        cep: limpoCep,
        logradouro: logradouro.trim(),
        numero: numero.trim(),
        complemento: complemento.trim(),
        bairro: bairro.trim(),
        cidade: cidade.trim(),
        estado: estadoUf,
        dataNascimento,
        optInNotificacoes,
      });

      setSucesso(true);
      setTimeout(() => setSucesso(false), 4000);
    } catch (saveErr: any) {
      console.error("Erro ao salvar faturamento:", saveErr);
      setErro(saveErr?.message || "Não deu para salvar. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  };

  if (loading) {
    return (
      <p role="status" className="at-pagina at-apoio">
        Buscando os seus dados…
      </p>
    );
  }
  if (!isAuthenticated) {
    return (
      <div className="at-pagina">
        <h1 className="at-titulo">Entre para preencher a nota</h1>
        <p className="mt-4 max-w-[52ch]">Os dados da nota fiscal ficam guardados na sua conta.</p>
        <Link href="/login?tab=signin" className="at-botao mt-7">
          Entrar
        </Link>
      </div>
    );
  }

  return (
    <div className="at-pagina">
      <Link href="/perfil" className="at-texto">
        Voltar ao perfil
      </Link>
      <h1 className="at-titulo mt-2">Dados para nota fiscal</h1>
      <p className="mt-4 max-w-[62ch]">
        Só usamos isto para emitir a nota de planos pagos. Está na{" "}
        <Link href="/privacidade" className="underline underline-offset-4">
          política de privacidade
        </Link>
        .
      </p>

      <form onSubmit={handleSalvar}>
        <h2 className="mt-10">Quem recebe a nota</h2>
        <div className={s.conta}>
          <label className="at-campo">
            CPF
            <input type="text" id="cpf" className="at-entrada" value={cpf} onChange={handleCpfChange} placeholder="000.000.000-00" maxLength={14} inputMode="numeric" aria-invalid={cpfValido === false || undefined} required />
            {cpfValido === false && <span className="text-traco-texto">Esse CPF não fecha. Confira os números.</span>}
          </label>
          <label className="at-campo">
            Telefone ou WhatsApp
            <input type="text" id="tel" className="at-entrada" value={telefone} onChange={handleTelefoneChange} placeholder="(00) 00000-0000" maxLength={15} inputMode="tel" autoComplete="tel-national" required />
          </label>
          <label className="at-campo">
            Data de nascimento
            <input type="text" id="nasc" className="at-entrada" value={dataNascimento} onChange={handleNascimentoChange} placeholder="DD/MM/AAAA" maxLength={10} inputMode="numeric" required />
          </label>
        </div>
        <label className="at-opcao mt-6 max-w-[62ch]">
          <input type="checkbox" checked={optInNotificacoes} onChange={(e) => setOptInNotificacoes(e.target.checked)} />
          Quero receber avisos do LemmaS por WhatsApp ou SMS
        </label>

        <h2 className="mt-10">Endereço</h2>
        <div className={s.conta}>
          <label className="at-campo">
            CEP
            <input type="text" id="cep" className="at-entrada" value={cep} onChange={handleCepChange} placeholder="00000-000" maxLength={9} inputMode="numeric" autoComplete="postal-code" required />
            <span role="status" className="at-apoio font-normal">
              {buscandoCep ? "Buscando o endereço…" : cepMensagem}
            </span>
          </label>
          <label className="at-campo">
            Rua ou avenida
            <input type="text" id="logradouro" className="at-entrada" value={logradouro} onChange={(e) => setLogradouro(e.target.value)} required />
          </label>
          <label className="at-campo">
            Número
            <input type="text" id="numero" className="at-entrada" value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="123 ou S/N" required />
          </label>
          <label className="at-campo">
            Complemento (opcional)
            <input type="text" id="complemento" className="at-entrada" value={complemento} onChange={(e) => setComplemento(e.target.value)} />
          </label>
          <label className="at-campo">
            Bairro
            <input type="text" id="bairro" className="at-entrada" value={bairro} onChange={(e) => setBairro(e.target.value)} required />
          </label>
          <label className="at-campo">
            Cidade
            <input type="text" id="cidade" className="at-entrada" value={cidade} onChange={(e) => setCidade(e.target.value)} required />
          </label>
          <label className="at-campo">
            Estado
            <select id="uf" className="at-entrada" value={estadoUf} onChange={(e) => setEstadoUf(e.target.value)} required>
              {ESTADOS_BRASIL.map((est) => (
                <option key={est.uf} value={est.uf}>
                  {est.nome}
                </option>
              ))}
            </select>
          </label>
        </div>

        {erro && (
          <p role="alert" data-erro className="at-aviso mt-8 max-w-[62ch]">
            {erro}
          </p>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="submit" className="at-botao" disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar dados"}
          </button>
          <span role="status">{sucesso && "Salvo na sua conta."}</span>
        </div>
      </form>
    </div>
  );
}
