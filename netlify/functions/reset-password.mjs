import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { supabase } from "../lib/supabase.mjs";

const SECRET_RE = /^[0-9a-f]{64}$/;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const sha256 = (value) => createHash("sha256").update(value).digest("hex");

const invalid = () => json({ error: "El enlace no es válido o ya expiró" }, 400);

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  const token = String(body.token ?? "");
  const password = String(body.password ?? "");

  if (password.length < 8 || password.length > 72) {
    return json({ error: "La contraseña debe tener entre 8 y 72 caracteres" }, 400);
  }

  // El token es solo el secreto de 64 caracteres hex
  if (!SECRET_RE.test(token)) return invalid();

  const { data: reset, error } = await supabase
    .from("password_resets")
    .select("id, user_id, expires_at, used_at")
    .eq("token_hash", sha256(token))
    .maybeSingle();

  if (error) {
    console.error(error);
    return json({ error: "Error interno" }, 500);
  }
  if (!reset || reset.used_at || new Date(reset.expires_at) <= new Date()) {
    return invalid();
  }

  const password_hash = await bcrypt.hash(password, 12);

  // Se consume el token primero. La condición used_at IS NULL hace que, si dos
  // peticiones llegan a la vez con el mismo enlace, solo una prospere.
  const { data: consumed, error: consumeError } = await supabase
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("id", reset.id)
    .is("used_at", null)
    .select("id");

  if (consumeError) {
    console.error(consumeError);
    return json({ error: "Error interno" }, 500);
  }
  if (!consumed || consumed.length === 0) return invalid();

  const { error: updateError } = await supabase
    .from("users")
    .update({ password_hash })
    .eq("id", reset.user_id);

  if (updateError) {
    console.error(updateError);
    // Se devuelve el token a "sin usar" para que pueda reintentar
    await supabase.from("password_resets").update({ used_at: null }).eq("id", reset.id);
    return json({ error: "Error interno" }, 500);
  }

  // Cualquier otro enlace pendiente de esa cuenta deja de servir
  await supabase
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("user_id", reset.user_id)
    .is("used_at", null);

  return json({ ok: true });
};

export const config = { path: "/api/reset-password" };
