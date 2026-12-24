"use client";
import { useEffect, useState } from 'react';
import { communityRequest } from '@/lib/community';
import { guardarApelido } from '@/lib/use-apelido';
import { useUserProfile } from '@/lib/use-user';

export default function CommunityAliasField() {
  const { profile, loading } = useUserProfile();
  return <AliasEditor key={profile.email} conta={profile.email} guest={profile.isGuest} loadingProfile={loading} />;
}
function AliasEditor({ conta, guest, loadingProfile }: { conta: string; guest: boolean; loadingProfile: boolean }) {
  const [alias, setAlias] = useState('');
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (guest || loadingProfile) return;
    const controller = new AbortController();
    communityRequest<{ alias: string | null }>('/api/community/profile', { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) { setAlias(data.alias || ''); setLoading(false); setNotice(''); }
    }).catch(() => { if (!controller.signal.aborted) { setNotice('Não foi possível carregar seu apelido.'); setLoading(false); } });
    return () => controller.abort();
  }, [guest, loadingProfile, retry]);
  if (guest && !loadingProfile) return <p>Entre na sua conta para escolher o seu apelido.</p>;
  return (
    <div id="apelido-comunidade" className="grid max-w-xl gap-3">
      <label htmlFor="community-alias" className="at-campo">
        Seu apelido nos comentários
        <input id="community-alias" className="at-entrada" value={alias} onChange={(event) => setAlias(event.target.value)} minLength={3} maxLength={30} autoComplete="nickname" disabled={loading || pending || loadingProfile} placeholder="Ex.: Aspirante_2027" />
      </label>
      <p className="at-apoio">De 3 a 30 letras, sem dados pessoais. Se você trocar, os comentários antigos também mudam.</p>
      <button type="button" className="at-contorno justify-self-start" disabled={loading || pending || loadingProfile || alias.trim().length < 3} onClick={async () => {
        setPending(true); setNotice('');
        try {
          const data = await communityRequest<{ alias: string }>('/api/community/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alias }) });
          setAlias(data.alias); guardarApelido(conta, data.alias); setNotice('Apelido salvo.');
        } catch (err) { setNotice(err instanceof Error ? err.message : 'Não foi possível salvar.'); }
        finally { setPending(false); }
      }}>
        {pending ? 'Salvando…' : 'Salvar apelido'}
      </button>
      {loading && <p role="status" className="at-apoio">Buscando o seu apelido…</p>}
      {notice && (
        <p role="status" className="at-aviso">
          {notice}{' '}
          {notice.includes('carregar') && (
            <button type="button" onClick={() => setRetry(retry + 1)} className="underline underline-offset-4">
              Tentar de novo
            </button>
          )}
        </p>
      )}
    </div>
  );
}
