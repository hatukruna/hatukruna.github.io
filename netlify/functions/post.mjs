import { supabase } from "../lib/supabase.mjs";
import { getSession } from "../lib/session.mjs";
import {
  json,
  serverError,
  UUID_RE,
  POST_SELECT,
  attachComments,
} from "../lib/posts.mjs";

// GET /api/post/:id
// Un post con TODOS sus comentarios visibles (en orden cronológico).
// Si hay sesión iniciada:
//  - registra una vista (una por usuario y post; repetir no suma)
//  - devuelve my_reaction: "like", "dislike" o null
export default async (req, context) => {
  if (req.method !== "GET") return json({ error: "Método no permitido" }, 405);

  const id = String(context.params?.id ?? "");
  if (!UUID_RE.test(id)) return json({ error: "Post no encontrado" }, 404);

  const session = getSession(req);

  const { data: post, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("id", id)
    .eq("is_hidden", false)
    .maybeSingle();

  if (error) return serverError(error);
  if (!post) return json({ error: "Post no encontrado" }, 404);

  let myReaction = null;

  if (session) {
    const [view, reaction] = await Promise.all([
      // Clave primaria (post_id, user_id): si ya existe no hace nada y no
      // devuelve filas. El trigger de la tabla es quien suma a views_count.
      supabase
        .from("post_views")
        .upsert(
          { post_id: id, user_id: session.id },
          { onConflict: "post_id,user_id", ignoreDuplicates: true }
        )
        .select("post_id"),
      supabase
        .from("post_reactions")
        .select("reaction")
        .eq("post_id", id)
        .eq("user_id", session.id)
        .maybeSingle(),
    ]);

    if (view.error) console.error(view.error);
    else if (view.data && view.data.length > 0) post.views_count += 1; // vista nueva

    if (reaction.error) console.error(reaction.error);
    else myReaction = reaction.data?.reaction ?? null;
  }

  const result = await attachComments([post]);
  if (result.error) return serverError(result.error);

  return json({ post: { ...result.posts[0], my_reaction: myReaction } });
};

export const config = { path: "/api/post/:id" };
