"use client";

import React, { useState } from "react";
import Link from "next/link";

interface LegalConsentCheckboxProps {
  onConsentChange?: (accepted: boolean) => void;
  defaultChecked?: boolean;
}

export const LegalConsentCheckbox = ({
  onConsentChange,
  defaultChecked = false,
}: LegalConsentCheckboxProps) => {
  const [accepted, setAccepted] = useState(defaultChecked);

  const handleToggle = () => {
    const nextValue = !accepted;
    setAccepted(nextValue);
    if (onConsentChange) {
      onConsentChange(nextValue);
    }
  };

  return (
    <div className="flex items-start gap-3">
      <input
        type="checkbox"
        id="legal-consent"
        checked={accepted}
        onChange={handleToggle}
        className="mt-0.5 size-[22px] shrink-0 accent-tinta"
        required
      />
      <p>
        <label htmlFor="legal-consent">Li e concordo com os</label>{" "}
        <Link href="/termos" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-traco-texto">
          Termos de Serviço
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-traco-texto">
          Política de Privacidade
        </Link>
      </p>
    </div>
  );
};
