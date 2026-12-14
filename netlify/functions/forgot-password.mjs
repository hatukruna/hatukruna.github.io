import { Resend } from "resend";
import { randomBytes, createHash } from "node:crypto";
import { supabase } from "../lib/supabase.mjs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN_MS = 60 * 1000; // mínimo 1 minuto entre correos para la misma cuenta

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const sha256 = (value) => createHash("sha256").update(value).digest("hex");

// Misma respuesta exista o no el correo, para no revelar qué cuentas existen
const GENERIC = {
  ok: true,
  message: "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.",
};

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return json({ error: "Correo electrónico inválido" }, 400);
  }

  const { data: user, error } = await supabase
    .from("users")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    console.error(error);
    return json({ error: "Error interno" }, 500);
  }
  if (!user) return json(GENERIC);

  // Límite: un correo por minuto para la misma cuenta
  const { data: last, error: lastError } = await supabase
    .from("password_resets")
    .select("created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastError) {
    console.error(lastError);
    return json({ error: "Error interno" }, 500);
  }
  if (last && Date.now() - new Date(last.created_at).getTime() < COOLDOWN_MS) {
    return json(GENERIC);
  }

  // Solo el hash queda en la base de datos; el secreto viaja únicamente en el correo.
  // expires_at usa el valor por defecto de la tabla (1 hora).
  const secret = randomBytes(32).toString("hex");

  const { data: reset, error: insertError } = await supabase
    .from("password_resets")
    .insert({ user_id: user.id, token_hash: sha256(secret) })
    .select("id")
    .single();

  if (insertError) {
    console.error(insertError);
    return json({ error: "Error interno" }, 500);
  }

  // Solo el enlace más reciente es válido: se anulan los anteriores pendientes
  const { error: invalidateError } = await supabase
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("used_at", null)
    .neq("id", reset.id);

  if (invalidateError) console.error(invalidateError);

  const baseUrl = process.env.SITE_URL ?? new URL(req.url).origin;
  const link = `${baseUrl}/reset-password?token=${secret}`;

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error: sendError } = await resend.emails.send({
      from: process.env.RESEND_FROM ?? "onboarding@resend.dev",
      to: email,
      subject: "Restablece tu contraseña",
      html: `
        <p>Recibimos una solicitud para restablecer tu contraseña.</p>
        <p><a href="${link}">Haz clic aquí para elegir una nueva contraseña</a></p>
        <p>El enlace caduca en 1 hora. Si no fuiste tú, ignora este correo.</p>
      `,
      text: `Recibimos una solicitud para restablecer tu contraseña.\n\nAbre este enlace para elegir una nueva (caduca en 1 hora):\n${link}\n\nSi no fuiste tú, ignora este correo.`,
    });
    if (sendError) throw sendError;
  } catch (e) {
    console.error("Error al enviar con Resend:", e);
    // Sin correo enviado no tiene sentido dejar el token vigente
    await supabase.from("password_resets").delete().eq("id", reset.id);
    return json({ error: "No se pudo enviar el correo" }, 500);
  }

  return json(GENERIC);
};

export const config = { path: "/api/forgot-password" };