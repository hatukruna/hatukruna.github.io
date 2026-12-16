import bcrypt from "bcryptjs";
import { supabase } from "../lib/supabase.mjs";
import {
  getSession,
  sessionCookie,
  clearSessionCookie,
} from "../lib/session.mjs";
import { withAvatar, removeUserAvatars } from "../lib/avatar.mjs";

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const USER_FIELDS = "id, username, role, avatar_path, created_at";

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

const readBody = async (req) => {
  try {
    return await req.json();
  } catch {
    return null;
  }
};

const serverError = (error) => {
  console.error(error);
  return json({ error: "Error interno" }, 500);
};

// GET /api/account
async function getAccount(req, session) {
  const { data, error } = await supabase
    .from("users")
    .select(USER_FIELDS)
    .eq("id", session.id)
    .maybeSingle();

  if (error) return serverError(error);
  if (!data) {
    // La cuenta ya no existe: se limpia la cookie
    return json({ error: "Sesión inválida" }, 401, {
      "Set-Cookie": clearSessionCookie(req),
    });
  }
  return json({ user: withAvatar(data) });
}

// GET /api/account/username-available?username=...
async function checkUsername(req, session) {
  const username = (new URL(req.url).searchParams.get("username") ?? "").trim();
  if (!USERNAME_RE.test(username)) {
    return json({ available: false, reason: "invalid" });
  }

  const { data, error } = await supabase
    .from("users")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (error) return serverError(error);
  if (!data) return json({ available: true });
  return json({
    available: false,
    reason: data.id === session.id ? "current" : "taken",
  });
}

// PATCH /api/account/username   { username }
async function changeUsername(req, session) {
  const body = await readBody(req);
  if (!body) return json({ error: "JSON inválido" }, 400);

  const username = String(body.username ?? "").trim();
  if (!USERNAME_RE.test(username)) {
    return json({ error: "Usuario: 3-20 caracteres (letras, números o _)" }, 400);
  }

  const { data, error } = await supabase
    .from("users")
    .update({ username })
    .eq("id", session.id)
    .select(USER_FIELDS)
    .maybeSingle();

  if (error) {
    if (error.code === "23505") return json({ error: "Ese usuario ya existe" }, 409);
    return serverError(error);
  }
  if (!data) return json({ error: "Sesión inválida" }, 401);

  // El nombre va dentro de la cookie, así que se vuelve a emitir
  return json({ user: withAvatar(data) }, 200, {
    "Set-Cookie": sessionCookie(req, data),
  });
}

// Comprueba la contraseña actual del usuario de la sesión.
// Devuelve { user } si es correcta, o { response } con el error a enviar.
async function verifyPassword(session, password) {
  const { data: user, error } = await supabase
    .from("users")
    .select("id, password_hash")
    .eq("id", session.id)
    .maybeSingle();

  if (error) return { response: serverError(error) };
  if (!user) return { response: json({ error: "Sesión inválida" }, 401) };

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return { response: json({ error: "La contraseña actual es incorrecta" }, 403) };
  }
  return { user };
}

// PATCH /api/account/password   { current_password, new_password }
async function changePassword(req, session) {
  const body = await readBody(req);
  if (!body) return json({ error: "JSON inválido" }, 400);

  const current = String(body.current_password ?? "");
  const next = String(body.new_password ?? "");

  if (next.length < 8 || next.length > 72) {
    return json({ error: "La contraseña debe tener entre 8 y 72 caracteres" }, 400);
  }

  const check = await verifyPassword(session, current);
  if (check.response) return check.response;

  const password_hash = await bcrypt.hash(next, 12);
  const { error } = await supabase
    .from("users")
    .update({ password_hash })
    .eq("id", session.id);

  if (error) return serverError(error);
  return json({ ok: true });
}

// DELETE /api/account   { password }
async function deleteAccount(req, session) {
  const body = await readBody(req);
  if (!body) return json({ error: "JSON inválido" }, 400);

  const check = await verifyPassword(session, String(body.password ?? ""));
  if (check.response) return check.response;

  const { error } = await supabase.from("users").delete().eq("id", session.id);

  if (error) {
    // 23503: otras tablas (posts, comentarios...) referencian a este usuario
    if (error.code === "23503") {
      return json({ error: "No se pudo eliminar: la cuenta tiene datos asociados" }, 409);
    }
    return serverError(error);
  }

  // La cuenta ya no existe: se borran también sus archivos del bucket
  await removeUserAvatars(session.id);

  return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie(req) });
}

export default async (req) => {
  const session = getSession(req);
  if (!session) return json({ error: "No has iniciado sesión" }, 401);

  const route = new URL(req.url).pathname.replace(/\/+$/, "");
  const method = req.method;

  if (route === "/api/account" && method === "GET") return getAccount(req, session);
  if (route === "/api/account" && method === "DELETE") return deleteAccount(req, session);
  if (route === "/api/account/username-available" && method === "GET") {
    return checkUsername(req, session);
  }
  if (route === "/api/account/username" && method === "PATCH") {
    return changeUsername(req, session);
  }
  if (route === "/api/account/password" && method === "PATCH") {
    return changePassword(req, session);
  }

  return json({ error: "Ruta no encontrada" }, 404);
};

export const config = { path: ["/api/account", "/api/account/*"] };
