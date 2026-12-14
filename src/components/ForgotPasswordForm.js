'use client'

import { useState } from 'react'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [alert, setAlert] = useState(null) // { type: 'success' | 'danger', text }
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setAlert(null)

    const mail = email.trim()
    if (mail.length > 254 || !EMAIL_RE.test(mail)) {
      setAlert({ type: 'danger', text: 'Ingresa un correo electrónico válido' })
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setAlert({ type: 'danger', text: data.error || 'No se pudo procesar la solicitud' })
        return
      }

      setAlert({ type: 'success', text: data.message })
      setEmail('')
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
        <legend>Recuperar contraseña</legend>
        <p>Ingresa el correo de tu cuenta y te enviaremos un enlace para elegir una nueva contraseña.</p>

        <div className='field-group'>
          <label className='top-label' htmlFor='email'>Correo electrónico</label>
          <input
            id='email'
            name='email'
            type='email'
            className={`full${alert?.type === 'danger' ? ' invalid' : ''}`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete='email'
            maxLength={254}
            required
          />
        </div>

        <div className='field-group'>
          <button type='submit' className='btn-form full' disabled={loading}>
            {loading ? 'Enviando...' : 'Enviar enlace'}
          </button>
        </div>

        <p className='text-center'>
          <a href='/login'>Volver a iniciar sesión</a>
        </p>
      </fieldset>
    </form>
  )
}
