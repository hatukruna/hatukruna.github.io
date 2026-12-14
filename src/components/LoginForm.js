'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginForm() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    if (!username.trim() || !password) {
      setError('Ingresa tu usuario y contraseña')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        setError(data.error || 'No se pudo iniciar sesión')
        setLoading(false)
        return
      }

      // La cookie de sesión ya quedó guardada: ir al inicio y refrescar el layout
      router.push('/')
      router.refresh()
    } catch {
      setError('No se pudo conectar con el servidor')
      setLoading(false)
    }
  }

  return (
    <form className='form width-750' onSubmit={handleSubmit} noValidate>
      {error && (
        <div className='alert-box type-danger' role='alert'>
          <p className='text'>{error}</p>
        </div>
      )}

      <fieldset>
        <legend>Inicia sesión</legend>

        <div className='field-group'>
          <label className='top-label' htmlFor='username'>Usuario</label>
          <input
            id='username'
            name='username'
            type='text'
            className={`full${error ? ' invalid' : ''}`}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete='username'
            maxLength={20}
            required
          />
        </div>

        <div className='field-group'>
          <label className='top-label' htmlFor='password'>Contraseña</label>
          <input
            id='password'
            name='password'
            type='password'
            className={`full${error ? ' invalid' : ''}`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete='current-password'
            maxLength={72}
            required
          />
        </div>

        <div className='field-group'>
          <button type='submit' className='btn-form full' disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </div>

        <p className='text-center'>
          ¿No tienes cuenta? <a href='/register'>Regístrate</a>
        </p>
      </fieldset>
    </form>
  )
}
