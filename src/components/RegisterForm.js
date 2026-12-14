'use client'

import { useState } from 'react'

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterForm() {
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [alert, setAlert] = useState(null) // { type: 'success' | 'danger', text }
  const [loading, setLoading] = useState(false)

  // Mismas reglas que valida /api/register
  function validate() {
    const errors = {}
    const mail = email.trim()
    if (mail.length > 254 || !EMAIL_RE.test(mail)) {
      errors.email = 'Ingresa un correo electrónico válido'
    }
    if (!USERNAME_RE.test(username.trim())) {
      errors.username = 'Usuario: 3-20 caracteres (letras, números o _)'
    }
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
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          username: username.trim(),
          password,
        }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setAlert({ type: 'danger', text: data.error || 'No se pudo completar el registro' })
        return
      }

      setAlert({
        type: 'success',
        text: `Cuenta creada. ¡Bienvenido, ${data.user.username}!`,
      })
      setEmail('')
      setUsername('')
      setPassword('')
      setConfirm('')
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

      <fieldset>
        <legend>Crea tu cuenta</legend>

        <div className='field-group'>
          <label className='top-label' htmlFor='email'>Correo electrónico</label>
          <input
            id='email'
            name='email'
            type='email'
            className={`full${fieldErrors.email ? ' invalid' : ''}`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete='email'
            maxLength={254}
            required
          />
          {fieldErrors.email && <p className='text-left'>{fieldErrors.email}</p>}
        </div>

        <div className='field-group'>
          <label className='top-label' htmlFor='username'>Usuario</label>
          <input
            id='username'
            name='username'
            type='text'
            className={`full${fieldErrors.username ? ' invalid' : ''}`}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete='username'
            maxLength={20}
            required
          />
          {fieldErrors.username && <p className='text-left'>{fieldErrors.username}</p>}
        </div>

        <div className='field-group'>
          <label className='top-label' htmlFor='password'>Contraseña</label>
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
            {loading ? 'Creando cuenta...' : 'Registrarme'}
          </button>
        </div>

        <p className='text-center'>
          ¿Ya tienes cuenta? <a href='/login'>Inicia sesión</a>
        </p>
      </fieldset>
    </form>
  )
}