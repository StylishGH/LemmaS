"use client";

import { useTheme } from "@/components/theme-provider";

export function BotaoNoite() {
  const { isLight, toggleTheme } = useTheme();
  return (
    <button type="button" className="at-noite" aria-label="Modo noite" aria-pressed={!isLight} onClick={toggleTheme}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8.5 8.5 0 1 1 9.500 4a6.800 6.800 0 0 0 10.500 10.500z" />
      </svg>
    </button>
  );
}
