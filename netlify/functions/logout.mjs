import { clearSessionCookie } from "../lib/session.mjs";

export default async (req) => {
  // Solo POST: así un enlace o una imagen en otra página no puede cerrar la sesión
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Método no permitido" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Funciona aunque no haya sesión: simplemente deja la cookie vacía
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": clearSessionCookie(req),
    },
  });
};

export const config = { path: "/api/logout" };