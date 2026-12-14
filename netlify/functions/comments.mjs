import { supabase } from "../lib/supabase.mjs";
import { getSession } from "../lib/session.mjs";
import {
  json,
  serverError,
  readBody,
  UUID_RE,
  COMMENT_SELECT,
  validateContent,
} from "../lib/posts.mjs";

// POST /api/comments   { post_id, content }
// Comenta un post. El autor sale siempre de la sesión.
async function createComment(req, session) {
  const body = await readBody(req);
  if (!body) return json({ error: "JSON inválido" }, 400);

  const postId = String(body.post_id ?? "");
  if (!UUID_RE.test(postId)) return json({ error: "Post inválido" }, 400);

  const checked = validateContent(body.content);
  if (checked.error) return json({ error: checked.error }, 400);

  // Solo se comenta un post que exista y esté visible
  const { data: post, error: postError } = await supabase
    .from("posts")
    .select("id")
    .eq("id", postId)
    .eq("is_hidden", false)
    .maybeSingle();

  if (postError) return serverError(postError);
  if (!post) return json({ error: "Post no encontrado" }, 404);

  const { data, error } = await supabase
    .from("comments")
    .insert({ post_id: post.id, user_id: session.id, content: checked.content })
    .select(COMMENT_SELECT)
    .single();

  if (error) {
    // 23503: el usuario de la sesión ya no existe
    if (error.code === "23503") return json({ error: "Sesión inválida" }, 401);
    return serverError(error);
  }

  return json({ comment: data }, 201);
}

// PATCH /api/comments/:id   { content }
// Edita un comentario propio. updated_at lo actualiza el trigger de la tabla.
async function updateComment(req, session, id) {
  if (!UUID_RE.test(id)) return json({ error: "Comentario no encontrado" }, 404);

  const body = await readBody(req);
  if (!body) return json({ error: "JSON inválido" }, 400);

  const checked = validateContent(body.content);
  if (checked.error) return json({ error: checked.error }, 400);

  // Solo el autor edita, y solo si el comentario sigue visible
  const { data, error } = await supabase
    .from("comments")
    .update({ content: checked.content })
    .eq("id", id)
    .eq("user_id", session.id)
    .eq("is_hidden", false)
    .select(COMMENT_SELECT)
    .maybeSingle();

  if (error) return serverError(error);
  if (!data) return json({ error: "Comentario no encontrado" }, 404);

  return json({ comment: data });
}

// DELETE /api/comments/:id
// Lo puede borrar su autor o el dueño del post donde está el comentario.
async function deleteComment(session, id) {
  if (!UUID_RE.test(id)) return json({ error: "Comentario no encontrado" }, 404);

  // Se trae también el dueño del post (comments.post_id → posts.user_id)
  const { data: comment, error } = await supabase
    .from("comments")
    .select("id, user_id, post:posts!post_id(user_id)")
    .eq("id", id)
    .maybeSingle();

  if (error) return serverError(error);
  if (!comment) return json({ error: "Comentario no encontrado" }, 404);

  const isAuthor = comment.user_id === session.id;
  const isPostOwner = comment.post?.user_id === session.id;
  if (!isAuthor && !isPostOwner) {
    return json({ error: "No puedes eliminar este comentario" }, 403);
  }

  const { error: deleteError } = await supabase
    .from("comments")
    .delete()
    .eq("id", id);

  if (deleteError) return serverError(deleteError);

  return json({ ok: true });
}

export default async (req) => {
  const session = getSession(req);
  if (!session) return json({ error: "Inicia sesión para continuar" }, 401);

  const route = new URL(req.url).pathname.replace(/\/+$/, "");

  if (route === "/api/comments" && req.method === "POST") {
    return createComment(req, session);
  }

  const match = route.match(/^\/api\/comments\/([^/]+)$/);
  if (match && req.method === "PATCH") return updateComment(req, session, match[1]);
  if (match && req.method === "DELETE") return deleteComment(session, match[1]);

  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: ["/api/comments", "/api/comments/:id"] };
