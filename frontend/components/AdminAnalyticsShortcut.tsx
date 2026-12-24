"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

export function AdminAnalyticsShortcut() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkAccess = async () => {
      try {
        const { data, error } = await createClient().rpc("is_analytics_admin");
        if (!cancelled) setIsAdmin(!error && data === true);
      } catch {
        if (!cancelled) setIsAdmin(false);
      }
    };

    void checkAccess();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!isAdmin) return null;

  return (
    <li>
      <span>
        <b>Administração</b>
        <span>Só aparece para quem administra o LemmaS.</span>
      </span>
      <span className="flex flex-wrap gap-x-5">
        <Link href="/admin/analytics" className="at-texto">
          Atividade
        </Link>
        <Link href="/admin/comments" className="at-texto">
          Comentários
        </Link>
        <Link href="/auditoria-figuras" className="at-texto">
          Figuras
        </Link>
      </span>
    </li>
  );
}
