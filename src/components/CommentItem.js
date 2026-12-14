'use client'

import { useState } from 'react'
import Link from 'next/link'
import PostText from './PostText'
import PostComposer from './PostComposer'

const styles = {
  content: { padding: '10px 20px' },
  header: { overflow: 'hidden' }, // contiene los botones que flotan a la derecha
  meta: { fontSize: 14, color: '#656565' },
  text: { whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
  edit: { cursor: 'pointer', color: '#414141', textDecoration: 'underline' },
  remove: { cursor: 'pointer', color: '#AA1111', textDecoration: 'underline' },
  error: { color: '#AA1111' },
}

const formatDate = (value) =>
  new Date(value).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })

// canEdit:   el usuario con sesión es el autor del comentario
// canDelete: es el autor del comentario o el dueño del post
// onSave(id, content) y onDelete(id) devuelven una promesa con { error } si fallan.
export default function CommentItem({ comment, canEdit, canDelete, onSave, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const edited = new Date(comment.updated_at) - new Date(comment.created_at) > 1000

  async function handleSave(content) {
    if (content === comment.content) {
      setEditing(false)
      return {}
    }
    const result = await onSave(comment.id, content)
    if (!result?.error) setEditing(false)
    return result ?? {}
  }

  async function handleDelete() {
    if (!window.confirm('¿Eliminar este comentario?')) return
    setBusy(true)
    setError(null)
    const result = await onDelete(comment.id)
    // Si salió bien, el padre lo quita de la lista y este componente desaparece
    if (result?.error) {
      setError(result.error)
      setBusy(false)
    }
  }

  return (
    <div className='list-group-item'>
      <div className='list-group-item-content' style={styles.content}>
        <div style={styles.header}>
          {canDelete && !editing && (
            <button
              type='button'
              className='btn-blank btn-top right'
              style={styles.remove}
              onClick={handleDelete}
              disabled={busy}
            >
              Eliminar
            </button>
          )}
          {canEdit && !editing && (
            <button
              type='button'
              className='btn-blank btn-top right'
              style={styles.edit}
              onClick={() => setEditing(true)}
              disabled={busy}
            >
              Editar
            </button>
          )}
          <Link href={`/user/${comment.author.username}`}>
            <strong>{comment.author.username}</strong>
          </Link>
          <span style={styles.meta}>
            {' '}· {formatDate(comment.created_at)}{edited && ' · editado'}
          </span>
        </div>

        {error && <p style={styles.error}>{error}</p>}

        {editing ? (
          <PostComposer
            initialValue={comment.content}
            submitLabel='Guardar'
            ariaLabel='Contenido del comentario'
            autoFocus
            onSubmit={handleSave}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <p style={styles.text}>
            <PostText text={comment.content} />
          </p>
        )}
      </div>
    </div>
  )
}
