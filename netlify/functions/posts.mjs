import { supabase } from "../lib/supabase.mjs";
import { getSession } from "../lib/session.mjs";
import {
  json,
  serverError,
  readBody,
  UUID_RE,
  POST_SELECT,
  validateContent,
  fetchPostPage,
} from "../lib/posts.mjs";

// GET /api/posts?limit=10&cursor=...
// Feed general: los posts más recientes con sus comentarios.
function getFeed(params) {
  return fetchPostPage({ params });
}

// GET /api/posts?user_id=<uuid>&limit=10&cursor=...
// Solo los posts del usuario con esa id.
function getUserPosts(params, userId) {
  if (!UUID_RE.test(userId)) return json({ error: "Id de usuario inválida" }, 400);
  return fetchPostPage({ params, userId });
}

// POST /api/posts   { content }
// Crea un post del usuario con sesión iniciada.
async function createPost(req, session) {
  const body = await readBody(req);
  if (!body) return json({ error: "JSON inválido" }, 400);

  const checked = validateContent(body.content);
  if (checked.error) return json({ error: checked.error }, 400);

  // El autor sale siempre de la sesión, nunca del cuerpo de la petición
  const { data, error } = await supabase
    .from("posts")
    .insert({ user_id: session.id, content: checked.content })
    .select(POST_SELECT)
    .single();

  if (error) {
    // 23503: el usuario de la sesión ya no existe
    if (error.code === "23503") return json({ error: "Sesión inválida" }, 401);
    return serverError(error);
  }

  return json({ post: { ...data, comments_count: 0, comments: [] } }, 201);
}

// PATCH /api/posts/:id   { content }
// Edita el texto de un post propio. updated_at lo actualiza el trigger de la tabla.
async function updatePost(req, session, id) {
  if (!UUID_RE.test(id)) return json({ error: "Post no encontrado" }, 404);

  const body = await readBody(req);
  if (!body) return json({ error: "JSON inválido" }, 400);

  const checked = validateContent(body.content);
  if (checked.error) return json({ error: checked.error }, 400);

  // Las condiciones user_id e is_hidden garantizan que solo se edite un post
  // propio y visible. Si no cumple, se responde 404 sin distinguir el motivo.
  const { data, error } = await supabase
    .from("posts")
    .update({ content: checked.content })
    .eq("id", id)
    .eq("user_id", session.id)
    .eq("is_hidden", false)
    .select(POST_SELECT)
    .maybeSingle();

  if (error) return serverError(error);
  if (!data) return json({ error: "Post no encontrado" }, 404);

  return json({ post: data });
}

// DELETE /api/posts/:id
// Borra un post propio. Sus comentarios, reacciones y vistas se borran solos
// (on delete cascade en la base de datos).
async function deletePost(session, id) {
  if (!UUID_RE.test(id)) return json({ error: "Post no encontrado" }, 404);

  const { data, error } = await supabase
    .from("posts")
    .delete()
    .eq("id", id)
    .eq("user_id", session.id)
    .select("id");

  if (error) return serverError(error);
  if (!data || data.length === 0) return json({ error: "Post no encontrado" }, 404);

  return json({ ok: true });
}

// PUT /api/posts/:id/reaction   { reaction: "like" | "dislike" | null }
// Fija la reacción del usuario a un post (null la quita). Los contadores del
// post los mantiene el trigger sync_post_reaction_counts.
async function setReaction(req, session, id) {
  if (!UUID_RE.test(id)) return json({ error: "Post no encontrado" }, 404);

  const body = await readBody(req);
  if (!body) return json({ error: "JSON inválido" }, 400);

  const reaction = body.reaction ?? null;
  if (reaction !== null && reaction !== "like" && reaction !== "dislike") {
    return json({ error: "Reacción inválida" }, 400);
  }

  const { data: post, error: postError } = await supabase
    .from("posts")
    .select("id")
    .eq("id", id)
    .eq("is_hidden", false)
    .maybeSingle();

  if (postError) return serverError(postError);
  if (!post) return json({ error: "Post no encontrado" }, 404);

  const { error } =
    reaction === null
      ? await supabase
          .from("post_reactions")
          .delete()
          .eq("post_id", id)
          .eq("user_id", session.id)
      : await supabase
          .from("post_reactions")
          .upsert(
            { post_id: id, user_id: session.id, reaction },
            { onConflict: "post_id,user_id" }
          );

  if (error) {
    if (error.code === "23503") return json({ error: "Sesión inválida" }, 401);
    return serverError(error);
  }

  // El trigger ya actualizó los contadores: se leen los valores finales
  const { data: counts, error: countsError } = await supabase
    .from("posts")
    .select("likes_count, dislikes_count")
    .eq("id", id)
    .single();

  if (countsError) return serverError(countsError);

  return json({ ...counts, my_reaction: reaction });
}

export default async (req) => {
  const url = new URL(req.url);
  const route = url.pathname.replace(/\/+$/, "");

  if (route === "/api/posts") {
    if (req.method === "GET") {
      const userId = url.searchParams.get("user_id");
      return userId ? getUserPosts(url.searchParams, userId) : getFeed(url.searchParams);
    }

    if (req.method === "POST") {
      const session = getSession(req);
      if (!session) return json({ error: "Inicia sesión para publicar" }, 401);
      return createPost(req, session);
    }
  }

  const match = route.match(/^\/api\/posts\/([^/]+)(\/reaction)?$/);
  if (match) {
    const [, id, reactionSuffix] = match;
    const session = getSession(req);

    if (!reactionSuffix && req.method === "PATCH") {
      if (!session) return json({ error: "Inicia sesión para editar" }, 401);
      return updatePost(req, session, id);
    }
    if (!reactionSuffix && req.method === "DELETE") {
      if (!session) return json({ error: "Inicia sesión para eliminar" }, 401);
      return deletePost(session, id);
    }
    if (reactionSuffix && req.method === "PUT") {
      if (!session) return json({ error: "Inicia sesión para reaccionar" }, 401);
      return setReaction(req, session, id);
    }
  }

  return json({ error: "Método no permitido" }, 405);
};

export const config = {
  path: ["/api/posts", "/api/posts/:id", "/api/posts/:id/reaction"],
};
