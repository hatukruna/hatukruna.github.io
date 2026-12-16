import { supabase } from "./supabase.mjs";

export const AVATAR_BUCKET = "avatars";

// URL pública de un archivo del bucket (o null si no hay avatar)
export function avatarUrl(path) {
  if (!path) return null;
  return supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
}

// Cambia avatar_path (ruta interna) por avatar_url (lo que usa el navegador)
export function withAvatar(user) {
  if (!user) return user;
  const { avatar_path, ...rest } = user;
  return { ...rest, avatar_url: avatarUrl(avatar_path) };
}

// Borra todos los archivos de un usuario en el bucket (carpeta <user_id>/)
export async function removeUserAvatars(userId) {
  const bucket = supabase.storage.from(AVATAR_BUCKET);

  const { data: files, error } = await bucket.list(userId);
  if (error) {
    console.error(error);
    return;
  }
  if (!files || files.length === 0) return;

  const { error: removeError } = await bucket.remove(
    files.map((file) => `${userId}/${file.name}`)
  );
  if (removeError) console.error(removeError);
}
