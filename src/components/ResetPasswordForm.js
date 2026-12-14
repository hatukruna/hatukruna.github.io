'use client'

import { useState } from 'react'

export default function ResetPasswordForm({ token }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [alert, setAlert] = useState(null) // { type: 'success' | 'danger', text }
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  // Sin token en la URL no hay nada que restablecer
  if (!token) {
    return (
      <div className='form width-750'>
        <div className='alert-box type-danger' role='alert'>
          <p className='text'>El enlace no es válido.</p>
        </div>
        <p className='text-center'>
          <a href='/forgot-password'>Solicitar un enlace nuevo</a>
        </p>
      </div>
    )
  }

  function validate() {
    const errors = {}
    if (password.length < 8 || password.length > 72) {
      errors.password = 'La contraseña debe tener entre 8 y 72 caracteres'
    }
    if (confirm !== password) {
      errors.confirm = 'Las contraseñas no coinciden'
    }
    return errors
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setAlert(null)

    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setLoading(true)
    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setAlert({ type: 'danger', text: data.error || 'No se pudo restablecer la contraseña' })
        return
      }

      setDone(true)
      setPassword('')
      setConfirm('')
      setAlert({ type: 'success', text: 'Contraseña actualizada. Ya puedes iniciar sesión.' })
    } catch {
      setAlert({ type: 'danger', text: 'No se pudo conectar con el servidor' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className='form width-750' onSubmit={handleSubmit} noValidate>
      {alert && (
        <div className={`alert-box type-${alert.type}`} role='alert'>
          <p className='text'>{alert.text}</p>
        </div>
      )}

      {done ? (
        <p className='text-center'>
          <a href='/login'>Ir a iniciar sesión</a>
        </p>
      ) : (
        <fieldset>
          <legend>Nueva contraseña</legend>

          <div className='field-group'>
            <label className='top-label' htmlFor='password'>Contraseña nueva</label>
            <input
              id='password'
              name='password'
              type='password'
              className={`full${fieldErrors.password ? ' invalid' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete='new-password'
              maxLength={72}
              required
            />
            {fieldErrors.password && <p className='text-left'>{fieldErrors.password}</p>}
          </div>

          <div className='field-group'>
            <label className='top-label' htmlFor='confirm'>Repetir contraseña</label>
            <input
              id='confirm'
              name='confirm'
              type='password'
              className={`full${fieldErrors.confirm ? ' invalid' : ''}`}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete='new-password'
              maxLength={72}
              required
            />
            {fieldErrors.confirm && <p className='text-left'>{fieldErrors.confirm}</p>}
          </div>

          <div className='field-group'>
            <button type='submit' className='btn-form full' disabled={loading}>
              {loading ? 'Guardando...' : 'Cambiar contraseña'}
            </button>
          </div>

          <p className='text-center'>
            <a href='/forgot-password'>Solicitar un enlace nuevo</a>
          </p>
        </fieldset>
      )}
    </form>
  )
}
