'use client'

import { useState, useEffect, useRef } from 'react'
import Avatar from './Avatar'

const AVATAR_SIZE = 400 // la foto final es de 400 x 400 px
const MAX_SOURCE_BYTES = 15 * 1024 * 1024 // tope razonable para fotos de celular
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const styles = {
  row: { display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
  note: { fontSize: 14, color: '#656565' },
  buttons: { marginTop: 10 },
  gap: { marginRight: 8 },
}

// Recorta el centro en cuadrado y reduce a 400x400. De paso elimina los metadatos
// de la foto (ubicación GPS, modelo de cámara...) porque se vuelve a dibujar.
async function toSquareBlob(file) {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - side) / 2
  const sy = (bitmap.height - side) / 2

  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_SIZE
  canvas.height = AVATAR_SIZE
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#FFFFFF' // las imágenes con transparencia quedan sobre blanco
  ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE)
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE)
  bitmap.close?.()

  // Si el navegador no sabe crear WebP, devuelve PNG: el servidor acepta ambos
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))),
      'image/webp',
      0.85
    )
  })
}

export default function AvatarUploader({ username, initialUrl = null }) {
  const [currentUrl, setCurrentUrl] = useState(initialUrl)
  const [pending, setPending] = useState(null) // { blob, previewUrl } sin guardar aún
  const [alert, setAlert] = useState(null) // { type: 'success' | 'danger', text }
  const [busy, setBusy] = useState(false)
  const inputRef = useRef(null)

  // Libera la vista previa cuando se guarda, se cancela o se cierra la página
  useEffect(() => {
    return () => {
      if (pending) URL.revokeObjectURL(pending.previewUrl)
    }
  }, [pending])

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // permite elegir de nuevo el mismo archivo
    if (!file) return
    setAlert(null)

    if (!ALLOWED_TYPES.includes(file.type)) {
      setAlert({ type: 'danger', text: 'Formato no permitido. Usa JPG, PNG o WebP' })
      return
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setAlert({ type: 'danger', text: 'La imagen es demasiado grande (máximo 15 MB)' })
      return
    }

    try {
      const blob = await toSquareBlob(file)
      setPending({ blob, previewUrl: URL.createObjectURL(blob) })
    } catch {
      setAlert({ type: 'danger', text: 'No se pudo leer la imagen' })
    }
  }

  async function handleSave() {
    if (!pending) return
    setBusy(true)
    setAlert(null)

    try {
      const res = await fetch('/api/avatar', {
        method: 'POST',
        headers: { 'Content-Type': pending.blob.type },
        body: pending.blob,
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setAlert({ type: 'danger', text: data.error || 'No se pudo subir la imagen' })
        return
      }
      setCurrentUrl(data.avatar_url)
      setPending(null)
      setAlert({ type: 'success', text: 'Foto de perfil actualizada' })
    } catch {
      setAlert({ type: 'danger', text: 'No se pudo conectar con el servidor' })
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    if (!window.confirm('¿Quitar tu foto de perfil?')) return
    setBusy(true)
    setAlert(null)

    try {
      const res = await fetch('/api/avatar', { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setAlert({ type: 'danger', text: data.error || 'No se pudo quitar la foto' })
        return
      }
      setCurrentUrl(null)
      setAlert({ type: 'success', text: 'Foto de perfil eliminada' })
    } catch {
      setAlert({ type: 'danger', text: 'No se pudo conectar con el servidor' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className='form' onSubmit={(e) => e.preventDefault()} noValidate>
      {alert && (
        <div className={`alert-box type-${alert.type}`} role='alert'>
          <p className='text'>{alert.text}</p>
        </div>
      )}

      <fieldset>
        <legend>Foto de perfil</legend>

        <div style={styles.row}>
          <Avatar
            url={pending ? pending.previewUrl : currentUrl}
            username={username}
            size={120}
          />

          <div>
            <input
              ref={inputRef}
              type='file'
              accept={ALLOWED_TYPES.join(',')}
              onChange={handleFile}
              disabled={busy}
              aria-label='Elegir foto de perfil'
            />
            <p style={styles.note}>
              JPG, PNG o WebP. Se recorta en cuadrado automáticamente.
            </p>

            <div style={styles.buttons}>
              {pending ? (
                <>
                  <button
                    type='button'
                    className='btn-form'
                    style={styles.gap}
                    onClick={handleSave}
                    disabled={busy}
                  >
                    {busy ? 'Subiendo...' : 'Guardar foto'}
                  </button>
                  <button
                    type='button'
                    className='btn-form'
                    onClick={() => setPending(null)}
                    disabled={busy}
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                currentUrl && (
                  <button
                    type='button'
                    className='btn-form btn-red'
                    onClick={handleRemove}
                    disabled={busy}
                  >
                    Quitar foto
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </fieldset>
    </form>
  )
}
