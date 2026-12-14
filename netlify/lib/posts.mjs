import { supabase } from "./supabase.mjs";

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Formato que devuelve Postgres para timestamptz, p. ej. 2026-12-12T18:00:00.123456+00:00
const CURSOR_RE = /^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/;

export const COMMENT_PREVIEW = 3; // comentarios que se muestran por post en el feed
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 30;

// users!user_id => la relación se resuelve por la columna user_id de cada tabla
const AUTHOR = "author:users!user_id(id, username)";

export const POST_SELECT = `id, content, created_at, updated_at, likes_count, dislikes_count, views_count, ${AUTHOR}`;
export const COMMENT_SELECT = `id, post_id, parent_id, content, created_at, updated_at, ${AUTHOR}`;

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export const serverError = (error) => {
  console.error(error);
  return json({ error: "Error interno" }, 500);
};

// Lee el cuerpo JSON de la petición; devuelve null si no es JSON válido
export const readBody = async (req) => {
  try {
    return await req.json();
  } catch {
    return null;
  }
};

// Límite de posts.content: check (char_length(btrim(content)) between 1 and 280)
export const MAX_POST_LENGTH = 280;

// Etiquetas HTML, comentarios y declaraciones <? ... : no se aceptan
const HTML_RE = /<\/?[a-z][^>]*>|<!--|<\?/i;
// Caracteres de control (menos \n y \t); el NUL además rompe el insert en Postgres
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

// Normaliza y valida el texto de un post. Devuelve { content } o { error }.
// Se cuenta por caracteres Unicode ([...texto]), igual que char_length() de Postgres.
export function validateContent(raw) {
  if (typeof raw !== "string") return { error: "El contenido es obligatorio" };
  if (raw.length > 1000) {
    return { error: `El máximo es ${MAX_POST_LENGTH} caracteres` };
  }

  const content = raw
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_RE, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (content.length === 0) return { error: "El contenido no puede estar vacío" };
  if ([...content].length > MAX_POST_LENGTH) {
    return { error: `El máximo es ${MAX_POST_LENGTH} caracteres` };
  }
  if (HTML_RE.test(content)) return { error: "No se permite HTML ni scripts" };

  return { content };
}

export function parseLimit(params) {
  const n = Number.parseInt(params.get("limit") ?? "", 10);
  if (!Number.isFinite(n)) return DEFAULT_LIMIT;
  return Math.min(Math.max(n, 1), MAX_LIMIT);
}

// Escapa los comodines de LIKE para que "50%" o "a_b" se busquen literalmente
export const escapeLike = (value) => value.replace(/[\\%_]/g, "\\$&");

// Agrega a cada post sus comentarios visibles (is_hidden = false), con autor.
//  - sin `preview`: todos los comentarios, en orden cronológico (hilo completo)
//  - con `preview`: solo los últimos N comentarios principales (parent_id null)
// En ambos casos `comments_count` cuenta todos los comentarios visibles del post.
export async function attachComments(posts, { preview = null } = {}) {
  if (posts.length === 0) return { posts: [] };

  const { data, error } = await supabase
    .from("comments")
    .select(COMMENT_SELECT)
    .in("post_id", posts.map((p) => p.id))
    .eq("is_hidden", false)
    .order("created_at", { ascending: true })
    .limit(1000);

  if (error) return { error };

  const byPost = new Map();
  for (const comment of data) {
    if (!byPost.has(comment.post_id)) byPost.set(comment.post_id, []);
    byPost.get(comment.post_id).push(comment);
  }

  return {
    posts: posts.map((post) => {
      const all = byPost.get(post.id) ?? [];
      const comments = preview
        ? all.filter((c) => !c.parent_id).slice(-preview)
        : all;
      return { ...post, comments_count: all.length, comments };
    }),
  };
}

// Consulta paginada de posts (más recientes primero) con sus comentarios.
//  - userId: solo los posts de ese usuario
//  - terms:  palabras que deben aparecer todas en el contenido (búsqueda)
//  - extra:  campos que se añaden a la respuesta
// Paginación por cursor: se pasa el `next_cursor` de la respuesta anterior.
export async function fetchPostPage({ params, userId = null, terms = [], extra = {} }) {
  const limit = parseLimit(params);

  const cursor = params.get("cursor");
  if (cursor && !CURSOR_RE.test(cursor)) {
    return json({ error: "Cursor inválido" }, 400);
  }

  let query = supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(limit + 1); // uno de más para saber si hay otra página

  if (cursor) query = query.lt("created_at", cursor);
  if (userId) query = query.eq("user_id", userId);
  for (const term of terms) query = query.ilike("content", `%${escapeLike(term)}%`);

  const { data, error } = await query;
  if (error) return serverError(error);

  const hasMore = data.length > limit;
  const page = hasMore ? data.slice(0, limit) : data;

  const result = await attachComments(page, { preview: COMMENT_PREVIEW });
  if (result.error) return serverError(result.error);

  return json({
    ...extra,
    posts: result.posts,
    next_cursor: hasMore ? page[page.length - 1].created_at : null,
  });
}
