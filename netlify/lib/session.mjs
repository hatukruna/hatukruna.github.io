import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_TTL = 60 * 60 * 24 * 7; // 7 días, en segundos

function sign(body) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("Falta la variable SESSION_SECRET");
  return createHmac("sha256", secret).update(body).digest("base64url");
}

// Token firmado: base64url(payload).firma-HMAC-SHA256
export function signSession(user) {
  const payload = {
    id: user.id,
    username: user.username,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

// Devuelve el payload de la sesión, o null si no hay cookie, la firma
// no coincide o ya expiró.
export function getSession(req) {
  const header = req.headers.get("cookie") ?? "";
  const pair = header
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith("session="));
  if (!pair) return null;

  const [body, sig] = pair.slice("session=".length).split(".");
  if (!body || !sig) return null;

  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (!payload.exp || payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

// Secure solo bajo https (en localhost con http el navegador la descartaría)
const secureFlag = (req) =>
  new URL(req.url).protocol === "https:" ? "; Secure" : "";

export const sessionCookie = (req, user) =>
  `session=${signSession(user)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL}${secureFlag(req)}`;

export const clearSessionCookie = (req) =>
  `session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag(req)}`;
