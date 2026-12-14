import { json, fetchPostPage } from "../lib/posts.mjs";

const MAX_TERMS = 5;

// GET /api/search?q=palabra&limit=10&cursor=...
// Posts cuyo contenido incluye TODAS las palabras de la búsqueda (sin
// distinguir mayúsculas), del más reciente al más antiguo.
export default async (req) => {
  if (req.method !== "GET") return json({ error: "Método no permitido" }, 405);

  const params = new URL(req.url).searchParams;
  const q = (params.get("q") ?? "").trim();

  if (q.length < 2) return json({ error: "Escribe al menos 2 caracteres" }, 400);
  if (q.length > 100) return json({ error: "La búsqueda es demasiado larga" }, 400);

  const terms = q.split(/\s+/).slice(0, MAX_TERMS);

  return fetchPostPage({ params, terms, extra: { query: q } });
};

export const config = { path: "/api/search" };
