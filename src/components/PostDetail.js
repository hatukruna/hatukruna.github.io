'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import PostText from './PostText'
import PostComposer from './PostComposer'
import CommentItem from './CommentItem'

const NETWORK_ERROR = 'No se pudo conectar con el servidor'

const styles = {
  meta: { fontSize: 14, color: '#656565' },
  text: { whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
  header: { overflow: 'hidden' }, // contiene los botones que flotan a la derecha
  edit: { cursor: 'pointer', color: '#414141', textDecoration: 'underline' },
  remove: { cursor: 'pointer', color: '#AA1111', textDecoration: 'underline' },
  reactions: { marginTop: 8 },
  reactionButton: { marginRight: 8 },
  active: { backgroundColor: '#5c5c5c', color: '#FEFEFE' },
}

const formatDate = (value) =>
  new Date(value).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })

// Nunca lanza: un fallo de red se devuelve como { ok: false, data: { error } }
async function request(path, method = 'GET', body) {
  try {
    const res = await fetch(path, {
      method,
      cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, data }
  } catch {
    return { ok: false, status: 0, data: { error: NETWORK_ERROR } }
  }
}

export default function PostDetail({ id }) {
  const router = useRouter()
  const [status, setStatus] = useState('loading') // 'loading' | 'ok' | 'notfound' | 'error'
  const [post, setPost] = useState(null)
  const [me, setMe] = useState(undefined) // undefined = comprobando, null = sin sesión
  const [editing, setEditing] = useState(false)
  const [reacting, setReacting] = useState(false)
  const [error, setError] = useState(null)

  // Cargar el post (con sesión, esta misma petición registra la vista)
  useEffect(() => {
    let cancelled = false
    request(`/api/post/${id}`).then(({ ok, status: code, data }) => {
      if (cancelled) return
      if (ok) {
        setPost(data.post)
        setStatus('ok')
      } else {
        setStatus(code === 404 ? 'notfound' : 'error')
      }
    })
    return () => { cancelled = true }
  }, [id])

  // Quién tiene sesión (si nadie, /api/account responde 401)
  useEffect(() => {
    let cancelled = false
    request('/api/account').then(({ ok, data }) => {
      if (!cancelled) setMe(ok ? data.user : null)
    })
    return () => { cancelled = true }
  }, [])

  if (status === 'loading') return <p className='text-center'>Cargando...</p>

  if (status === 'notfound') {
    return (
      <div className='alert-box type-warning' role='alert'>
        <p className='text'>Este post no existe o fue eliminado.</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className='alert-box type-danger' role='alert'>
        <p className='text'>No se pudo cargar el post.</p>
      </div>
    )
  }

  const loggedIn = Boolean(me)
  const isOwner = loggedIn && me.id === post.author.id
  const edited = new Date(post.updated_at) - new Date(post.created_at) > 1000

  // ---------- Post ----------

  async function savePost(content) {
    if (content === post.content) {
      setEditing(false)
      return {}
    }
    const { ok, data } = await request(`/api/posts/${id}`, 'PATCH', { content })
    if (!ok) return { error: data.error || 'No se pudo guardar el cambio' }

    setPost((p) => ({ ...p, content: data.post.content, updated_at: data.post.updated_at }))
    setEditing(false)
    return {}
  }

  async function deletePost() {
    if (!window.confirm('¿Eliminar este post? También se borrarán sus comentarios. Esta acción no se puede deshacer.')) {
      return
    }
    setError(null)
    const { ok, data } = await request(`/api/posts/${id}`, 'DELETE')
    if (!ok) {
      setError(data.error || 'No se pudo eliminar el post')
      return
    }
    router.push('/')
    router.refresh()
  }

  // Pulsar la reacción que ya tienes la quita
  async function react(kind) {
    if (!loggedIn || reacting) return
    setReacting(true)
    setError(null)

    const next = post.my_reaction === kind ? null : kind
    const { ok, data } = await request(`/api/posts/${id}/reaction`, 'PUT', { reaction: next })
    setReacting(false)

    if (!ok) {
      setError(data.error || 'No se pudo registrar tu reacción')
      return
    }
    setPost((p) => ({
      ...p,
      likes_count: data.likes_count,
      dislikes_count: data.dislikes_count,
      my_reaction: data.my_reaction,
    }))
  }

  // ---------- Comentarios ----------

  async function addComment(content) {
    const { ok, data } = await request('/api/comments', 'POST', { post_id: id, content })
    if (!ok) return { error: data.error || 'No se pudo comentar' }

    setPost((p) => ({ ...p, comments: [...p.comments, data.comment] }))
    return {}
  }

  async function saveComment(commentId, content) {
    const { ok, data } = await request(`/api/comments/${commentId}`, 'PATCH', { content })
    if (!ok) return { error: data.error || 'No se pudo guardar el cambio' }

    setPost((p) => ({
      ...p,
      comments: p.comments.map((c) =>
        c.id === commentId
          ? { ...c, content: data.comment.content, updated_at: data.comment.updated_at }
          : c
      ),
    }))
    return {}
  }

  async function deleteComment(commentId) {
    const { ok, data } = await request(`/api/comments/${commentId}`, 'DELETE')
    if (!ok) return { error: data.error || 'No se pudo eliminar el comentario' }

    setPost((p) => ({ ...p, comments: p.comments.filter((c) => c.id !== commentId) }))
    return {}
  }

  const reactionStyle = (kind) => ({
    ...styles.reactionButton,
    ...(post.my_reaction === kind ? styles.active : {}),
    opacity: loggedIn ? 1 : 0.6,
  })

  // Más recientes primero, justo debajo del formulario
  const comments = [...post.comments].reverse()

  return (
    <div>
      {error && (
        <div className='alert-box type-danger' role='alert'>
          <p className='text'>{error}</p>
        </div>
      )}

      <div className='list-group box'>
        <div className='list-group-item'>
          <div className='list-group-item-header' style={styles.header}>
            {isOwner && !editing && (
              <button
                type='button'
                className='btn-blank btn-top right'
                style={styles.remove}
                onClick={deletePost}
              >
                Eliminar
              </button>
            )}
            {isOwner && !editing && (
              <button
                type='button'
                className='btn-blank btn-top right'
                style={styles.edit}
                onClick={() => setEditing(true)}
              >
                Editar
              </button>
            )}
            <Link href={`/user/${post.author.username}`}>
              <strong>{post.author.username}</strong>
            </Link>
            <span style={styles.meta}>
              {' '}· {formatDate(post.created_at)}{edited && ' · editado'}
            </span>
          </div>

          <div className='list-group-item-content'>
            {editing ? (
              <PostComposer
                initialValue={post.content}
                submitLabel='Guardar'
                autoFocus
                onSubmit={savePost}
                onCancel={() => setEditing(false)}
              />
            ) : (
              <p style={styles.text}>
                <PostText text={post.content} />
              </p>
            )}

            <p style={styles.meta}>
              {post.views_count} vistas · {post.comments.length} comentarios
            </p>

            <div className='form' style={styles.reactions}>
              <button
                type='button'
                className='btn-form'
                style={reactionStyle('like')}
                aria-pressed={post.my_reaction === 'like'}
                disabled={!loggedIn || reacting}
                onClick={() => react('like')}
              >
                Me gusta · {post.likes_count}
              </button>
              <button
                type='button'
                className='btn-form'
                style={reactionStyle('dislike')}
                aria-pressed={post.my_reaction === 'dislike'}
                disabled={!loggedIn || reacting}
                onClick={() => react('dislike')}
              >
                No me gusta · {post.dislikes_count}
              </button>
            </div>

            {me === null && (
              <p style={styles.meta}>
                <Link href='/login'>Inicia sesión</Link> para reaccionar y comentar.
              </p>
            )}
          </div>
        </div>
      </div>

      <h3 className='box'>Comentarios ({post.comments.length})</h3>

      {loggedIn && (
        <div className='box'>
          <PostComposer
            placeholder='Escribe un comentario'
            submitLabel='Comentar'
            ariaLabel='Contenido del comentario'
            onSubmit={addComment}
          />
        </div>
      )}

      {comments.length === 0 ? (
        <p className='box'>Todavía no hay comentarios.</p>
      ) : (
        <div className='list-group box'>
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              canEdit={loggedIn && comment.author.id === me.id}
              // El autor del comentario o el dueño del post pueden borrarlo
              canDelete={loggedIn && (comment.author.id === me.id || isOwner)}
              onSave={saveComment}
              onDelete={deleteComment}
            />
          ))}
        </div>
      )}
    </div>
  )
}
