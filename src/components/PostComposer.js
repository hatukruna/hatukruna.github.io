'use client'

import { useState } from 'react'

// Mismo límite que la tabla: check (char_length(btrim(content)) between 1 and 280)
export const MAX_POST_LENGTH = 280

// Mismas reglas que valida el servidor (lib/posts.mjs)
const HTML_RE = /<\/?[a-z][^>]*>|<!--|<\?/i

// Cuenta caracteres Unicode, igual que char_length() de Postgres
// (un emoji cuenta como 1, aunque en JavaScript .length dé 2)
const countChars = (text) => [...text].length

const styles = {
  bar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  count: { fontSize: 14, color: '#656565' },
  over: { fontSize: 14, color: '#AA1111', fontWeight: 'bold' },
  textarea: { resize: 'vertical' },
  cancel: { marginRight: 8 },
}

// Sirve para crear (sin initialValue) y para editar (con initialValue).
// onSubmit(content) debe devolver una promesa con { error } si falla.
export default function PostComposer({
  initialValue = '',
  submitLabel = 'Publicar',
  placeholder = '¿Qué está pasando?',
  ariaLabel = 'Contenido del post',
  autoFocus = false,
  onSubmit,
  onCancel,
}) {
  const [text, setText] = useState(initialValue)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  // Se cuenta el texto sin espacios en los extremos, porque el servidor lo recorta
  const used = countChars(text.trim())
  const over = used > MAX_POST_LENGTH
  const disabled = busy || over || used === 0

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    const content = text.trim()
    if (!content) {
      setError('Escribe algo antes de publicar')
      return
    }
    if (countChars(content) > MAX_POST_LENGTH) {
      setError(`El máximo es ${MAX_POST_LENGTH} caracteres`)
      return
    }
    if (HTML_RE.test(content)) {
      setError('No se permite HTML ni scripts')
      return
    }

    setBusy(true)
    const result = await onSubmit(content)
    setBusy(false)

    if (result?.error) {
      setError(result.error)
      return
    }
    setText(initialValue) // al crear queda vacío; al editar el padre cierra el editor
  }

  return (
    <form className='form' onSubmit={handleSubmit} noValidate>
      {error && (
        <div className='alert-box type-danger' role='alert'>
          <p className='text'>{error}</p>
        </div>
      )}

      <textarea
        className={`full${over ? ' invalid' : ''}`}
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        style={styles.textarea}
      />

      <div style={styles.bar}>
        <span style={over ? styles.over : styles.count}>
          {used}/{MAX_POST_LENGTH}
        </span>

        <span>
          {onCancel && (
            <button
              type='button'
              className='btn-form'
              onClick={onCancel}
              disabled={busy}
              style={styles.cancel}
            >
              Cancelar
            </button>
          )}
          <button
            type='submit'
            className='btn-form'
            disabled={disabled}
            style={{ opacity: disabled ? 0.5 : 1 }}
          >
            {busy ? 'Guardando...' : submitLabel}
          </button>
        </span>
      </div>
    </form>
  )
}
