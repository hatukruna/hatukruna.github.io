import bcrypt from "bcryptjs";
import { supabase } from "../lib/supabase.mjs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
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
  // El correo se guarda siempre en minúsculas para que la búsqueda y la
  // restricción de unicidad no dependan de mayúsculas
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return json({ error: "Usuario: 3-20 caracteres (letras, números o _)" }, 400);
  }
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return json({ error: "Correo electrónico inválido" }, 400);
  }
  if (password.length < 8 || password.length > 72) {
    return json({ error: "La contraseña debe tener entre 8 y 72 caracteres" }, 400);
  }

  const password_hash = await bcrypt.hash(password, 12);

  // El rol nunca viene del cliente: la base de datos asigna 'guest' por defecto
  const { data, error } = await supabase
    .from("users")
    .insert({ username, email, password_hash })
    .select("id, username, role, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      // Violación de unicidad: se distingue por el nombre de la restricción
      const detail = `${error.message ?? ""} ${error.details ?? ""}`;
      if (detail.includes("email")) {
        return json({ error: "Ese correo ya está registrado" }, 409);
      }
      return json({ error: "Ese usuario ya existe" }, 409);
    }
    console.error(error);
    return json({ error: "Error interno" }, 500);
  }

  return json({ user: data }, 201);
};

export const config = { path: "/api/register" };