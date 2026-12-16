import { supabase } from "../lib/supabase.mjs";
import { getSession } from "../lib/session.mjs";
import { json, serverError } from "../lib/posts.mjs";
import { AVATAR_BUCKET, avatarUrl, removeUserAvatars } from "../lib/avatar.mjs";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB (el bucket también lo limita)

const ascii = (bytes, start, end) =>
  Buffer.from(bytes.subarray(start, end)).toString("latin1");

// El tipo se deduce de los primeros bytes del archivo: el Content-Type que
// manda el navegador no es de fiar. SVG queda fuera a propósito (puede traer scripts).
function detectImageType(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (bytes.length >= 8 && ascii(bytes, 1, 4) === "PNG" && bytes[0] === 0x89) {
    return { mime: "image/png", ext: "png" };
  }
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

async function getCurrentAvatarPath(session) {
  const { data, error } = await supabase
    .from("users")
    .select("avatar_path")
    .eq("id", session.id)
    .maybeSingle();
  return { data, error };
}

// POST /api/avatar   (cuerpo = los bytes de la imagen)
async function uploadAvatar(req, session) {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return json({ error: "La imagen supera los 2 MB" }, 413);

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0) return json({ error: "No se recibió ninguna imagen" }, 400);
  if (bytes.length > MAX_BYTES) return json({ error: "La imagen supera los 2 MB" }, 413);

  const type = detectImageType(bytes);
  if (!type) return json({ error: "Formato no permitido. Usa JPG, PNG o WebP" }, 415);

  const { data: current, error: currentError } = await getCurrentAvatarPath(session);
  if (currentError) return serverError(currentError);
  if (!current) return json({ error: "Sesión inválida" }, 401);

  // Carpeta por usuario y nombre único: así el navegador y la CDN nunca
  // sirven una versión vieja de la foto
  const path = `${session.id}/${Date.now()}.${type.ext}`;

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, Buffer.from(bytes), {
      contentType: type.mime,
      cacheControl: "31536000",
      upsert: false,
    });
  if (uploadError) return serverError(uploadError);

  const { error: updateError } = await supabase
    .from("users")
    .update({ avatar_path: path })
    .eq("id", session.id);

  if (updateError) {
    // Si no se pudo guardar la ruta, no se deja el archivo huérfano
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    return serverError(updateError);
  }

  // Se borra la foto anterior (si falla, no pasa nada: queda como sobrante)
  if (current.avatar_path) {
    const { error: removeError } = await supabase.storage
      .from(AVATAR_BUCKET)
      .remove([current.avatar_path]);
    if (removeError) console.error(removeError);
  }

  return json({ avatar_url: avatarUrl(path) });
}

// DELETE /api/avatar
async function deleteAvatar(session) {
  const { data: current, error } = await getCurrentAvatarPath(session);
  if (error) return serverError(error);
  if (!current) return json({ error: "Sesión inválida" }, 401);

  const { error: updateError } = await supabase
    .from("users")
    .update({ avatar_path: null })
    .eq("id", session.id);
  if (updateError) return serverError(updateError);

  await removeUserAvatars(session.id);

  return json({ avatar_url: null });
}

export default async (req) => {
  const session = getSession(req);
  if (!session) return json({ error: "Inicia sesión para continuar" }, 401);

  if (req.method === "POST") return uploadAvatar(req, session);
  if (req.method === "DELETE") return deleteAvatar(session);

  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: "/api/avatar" };
