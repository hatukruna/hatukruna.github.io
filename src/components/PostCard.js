'use client'

import { useState } from 'react'
import Link from 'next/link'
import PostText from './PostText'
import PostComposer from './PostComposer'

const styles = {
  meta: { fontSize: 14, color: '#656565' },
  text: { whiteSpace: 'pre-wrap', wordBreak: 'break-word' },
  comment: { marginLeft: 20 },
  commentContent: { padding: '10px 20px' },
  edit: { cursor: 'pointer', color: '#414141', textDecoration: 'underline' },
}

const formatDate = (value) =>
  new Date(value).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })

// canEdit: el usuario con sesión es el autor del post.
// onSave(id, content) debe devolver una promesa con { error } si falla.
export default function PostCard({ post, canEdit = false, onSave }) {
  const [editing, setEditing] = useState(false)

  const hiddenComments = post.comments_count - post.comments.length
  // created_at y updated_at son iguales al crear; difieren solo si se editó el texto
  const edited = new Date(post.updated_at) - new Date(post.created_at) > 1000

  async function handleSave(content) {
    if (content === post.content) {
      setEditing(false)
      return {}
    }
    const result = await onSave(post.id, content)
    if (!result?.error) setEditing(false)
    return result ?? {}
  }

  return (
    <div className='list-group box'>
      <div className='list-group-item'>
        <div className='list-group-item-header'>
          {canEdit && !editing && (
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
            {' '}· <Link href={`/post/${post.id}`}>{formatDate(post.created_at)}</Link>{edited && ' · editado'}
          </span>
        </div>

        <div className='list-group-item-content'>
          {editing ? (
            <PostComposer
              initialValue={post.content}
              submitLabel='Guardar'
              autoFocus
              onSubmit={handleSave}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <p style={styles.text}>
              <PostText text={post.content} />  
            </p>
          )}
          <p style={styles.meta}>
            {post.likes_count} me gusta · {post.dislikes_count} no me gusta · {post.views_count} vistas · {post.comments_count} comentarios
          </p>
        </div>
      </div>

      {post.comments.map((comment) => (
        <div className='list-group-item' style={styles.comment} key={comment.id}>
          <div className='list-group-item-content' style={styles.commentContent}>
            <p>
              <Link href={`/user/${comment.author.username}`}>
                <strong>{comment.author.username}</strong>
              </Link>
              <span style={styles.meta}> · {formatDate(comment.created_at)}</span>
            </p>
            <p style={styles.text}>
              <PostText text={comment.content} />
            </p>
          </div>
        </div>
      ))}

      {hiddenComments > 0 && (
        <div className='list-group-item' style={styles.comment}>
          <div className='list-group-item-content' style={styles.commentContent}>
            <Link href={`/post/${post.id}`}>Ver todos los comentarios ({post.comments_count})</Link>
          </div>
        </div>
      )}
    </div>
  )
}
