import type { createClient } from "./supabase-server";

type Client = Awaited<ReturnType<typeof createClient>>;
type Owner =
  | { ok: true; alunoId: number; userId: string }
  | { ok: false; status: number; message: string };

export async function resolveAttemptOwner(client: Client): Promise<Owner> {
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user?.email) {
    return { ok: false, status: 401, message: "Entre novamente para salvar a tentativa." };
  }

  const lookup = () => client.from("usuarios").select("id").eq("email", user.email!).maybeSingle();
  let profile = await lookup();
  if (!profile.error && !profile.data) {
    const inserted = await client.from("usuarios").insert({
      nome: user.user_metadata?.full_name || user.email.split("@")[0] || "Aluno LEMMAS",
      email: user.email,
      senha_hash: "supabase_managed",
      escolaridade: "Ensino Superior",
    });
    if (!inserted.error || inserted.error.code === "23505") {
      profile = await lookup();
    }
  }

  const id = profile.data?.id;
  if (profile.error || !id || Number(id) === 9999) {
    return { ok: false, status: 503, message: "Não foi possível identificar seu perfil para salvar a tentativa." };
  }
  return { ok: true, alunoId: id, userId: user.id };
}
