import bcrypt from "bcryptjs";
import { supabase } from "../lib/supabase.mjs";
import { sessionCookie } from "../lib/session.mjs";

// Hash de relleno: se compara cuando el usuario no existe para que la
// respuesta tarde lo mismo y no se pueda averiguar qué usuarios existen.
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 12);

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  const username = String(body.username ?? "").trim();
  const password = String(body.password ?? "");

  if (!username || !password || username.length > 20 || password.length > 72) {
    return json({ error: "Usuario o contraseña incorrectos" }, 401);
  }

  const { data: user, error } = await supabase
    .from("users")
    .select("id, username, role, password_hash, created_at")
    .eq("username", username)
    .maybeSingle();

  if (error) {
    console.error(error);
    return json({ error: "Error interno" }, 500);
  }

  // Siempre se ejecuta bcrypt.compare, exista o no el usuario
  const valid = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) {
    return json({ error: "Usuario o contraseña incorrectos" }, 401);
  }

  let cookie;
  try {
    cookie = sessionCookie(req, user);
  } catch (e) {
    console.error(e);
    return json({ error: "Error interno" }, 500);
  }

  const { password_hash, ...safeUser } = user;
  return json({ user: safeUser }, 200, { "Set-Cookie": cookie });
};

export const config = { path: "/api/login" };
