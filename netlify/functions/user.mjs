import { supabase } from "../lib/supabase.mjs";
import { withAvatar } from "../lib/avatar.mjs";

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export default async (req, context) => {
  if (req.method !== "GET") return json({ error: "Método no permitido" }, 405);

  const slug = String(context.params?.slug ?? "");
  if (!USERNAME_RE.test(slug)) return json({ error: "Usuario no encontrado" }, 404);

  // Solo datos públicos (nunca rol ni hash). La id ya es pública: viene en el autor
  // de cada post y sirve para pedir /api/posts?user_id=
  const { data, error } = await supabase
    .from("users")
    .select("id, username, avatar_path, created_at")
    .eq("username", slug)
    .maybeSingle();

  if (error) {
    console.error(error);
    return json({ error: "Error interno" }, 500);
  }
  if (!data) return json({ error: "Usuario no encontrado" }, 404);

  return json({ user: withAvatar(data) });
};

export const config = { path: "/api/user/:slug" };
