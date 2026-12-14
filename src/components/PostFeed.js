'use client'

import { useState, useEffect } from 'react'
import PostCard from './PostCard'
import PostComposer from './PostComposer'

const PAGE_SIZE = 10

async function request(path, method = 'GET', body) {
  const res = await fetch(path, {
    method,
    cache: 'no-store',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, data }
}

// Sin props muestra el feed general. Con userId solo los posts de ese usuario.
// Con sesión iniciada:
//  - aparece el formulario para publicar (en un perfil, solo en el propio)
//  - los posts propios muestran el botón Editar
export default function PostFeed({ userId = null }) {
  const [me, setMe] = useState(null) // usuario con sesión, o null
  const [posts, setPosts] = useState([])
  const [cursor, setCursor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const canCompose = Boolean(me) && (!userId || me.id === userId)

  async function load(after) {
    setLoading(true)
    setError(null)

    const params = new URLSearchParams({ limit: String(PAGE_SIZE) })
    if (after) params.set('cursor', after)
    if (userId) params.set('user_id', userId)

    try {
      const { ok, data } = await request(`/api/posts?${params}`)
      if (!ok) {
        setError(data.error || 'No se pudieron cargar las publicaciones')
        return
      }
      setPosts((prev) => (after ? [...prev, ...data.posts] : data.posts))
      setCursor(data.next_cursor)
    } catch {
      setError('No se pudo conectar con el servidor')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  // Quién tiene sesión (si nadie, /api/account responde 401)
  useEffect(() => {
    let cancelled = false
    request('/api/account')
      .then(({ ok, data }) => { if (!cancelled) setMe(ok ? data.user : null) })
      .catch(() => { if (!cancelled) setMe(null) })
    return () => { cancelled = true }
  }, [])

  async function createPost(content) {
    try {
      const { ok, data } = await request('/api/posts', 'POST', { content })
      if (!ok) return { error: data.error || 'No se pudo publicar' }
      setPosts((prev) => [data.post, ...prev])
      return {}
    } catch {
      return { error: 'No se pudo conectar con el servidor' }
    }
  }

  async function savePost(id, content) {
    try {
      const { ok, data } = await request(`/api/posts/${id}`, 'PATCH', { content })
      if (!ok) return { error: data.error || 'No se pudo guardar el cambio' }
      setPosts((prev) =>
        prev.map((post) =>
          post.id === id
            ? { ...post, content: data.post.content, updated_at: data.post.updated_at }
            : post
        )
      )
      return {}
    } catch {
      return { error: 'No se pudo conectar con el servidor' }
    }
  }

  return (
    <div>
      {canCompose && (
        <div className='box'>
          <PostComposer onSubmit={createPost} />
        </div>
      )}

      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          canEdit={Boolean(me) && post.author.id === me.id}
          onSave={savePost}
        />
      ))}

      {error && (
        <div className='alert-box type-danger' role='alert'>
          <p className='text'>{error}</p>
        </div>
      )}

      {!loading && !error && posts.length === 0 && (
        <p>No se ha encontrado posts para mostrar.</p>
      )}

      {loading && <p className='text-center'>Cargando...</p>}

      {!loading && cursor && (
        <div className='form text-center'>
          <button type='button' className='btn-form' onClick={() => load(cursor)}>
            Cargar más
          </button>
        </div>
      )}
    </div>
  )
}
