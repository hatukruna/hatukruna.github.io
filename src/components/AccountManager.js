'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AvatarUploader from '@/components/AvatarUploader'

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/

const CHECK_TEXT = {
  invalid: 'Usuario: 3-20 caracteres (letras, números o _)',
  current: 'Ese es tu usuario actual',
  taken: 'Ese usuario ya está en uso',
  error: 'No se pudo comprobar la disponibilidad',
}

async function api(path, method = 'GET', body) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

function Alert({ alert }) {
  if (!alert) return null
  return (
    <div className={`alert-box type-${alert.type}`} role='alert'>
      <p className='text'>{alert.text}</p>
    </div>
  )
}

export default function AccountManager() {
  const router = useRouter()
  const [user, setUser] = useState(null)

  // Cambiar usuario
  const [newUsername, setNewUsername] = useState('')
  const [check, setCheck] = useState(null) // null | { checking } | { available, reason }
  const [userAlert, setUserAlert] = useState(null)
  const [userBusy, setUserBusy] = useState(false)

  // Cambiar contraseña
  const [currentPass, setCurrentPass] = useState('')
  const [newPass, setNewPass] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [passAlert, setPassAlert] = useState(null)
  const [passBusy, setPassBusy] = useState(false)

  // Eliminar cuenta
  const [deletePass, setDeletePass] = useState('')
  const [deleteAlert, setDeleteAlert] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  // Cargar la cuenta; sin sesión se manda al login
  useEffect(() => {
    let cancelled = false
    api('/api/account').then(({ ok, status, data }) => {
      if (cancelled) return
      if (status === 401) {
        router.push('/login')
        return
      }
      if (ok) setUser(data.user)
    })
    return () => {
      cancelled = true
    }
  }, [router])

  // Comprobar disponibilidad del usuario con un pequeño retraso al escribir
  useEffect(() => {
    const value = newUsername.trim()
    if (!value) {
      setCheck(null)
      return
    }
    if (!USERNAME_RE.test(value)) {
      setCheck({ available: false, reason: 'invalid' })
      return
    }

    setCheck({ checking: true })
    let cancelled = false
    const timer = setTimeout(async () => {
      const { ok, data } = await api(
        `/api/account/username-available?username=${encodeURIComponent(value)}`
      )
      if (!cancelled) setCheck(ok ? data : { available: false, reason: 'error' })
    }, 400)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [newUsername])

  async function handleUsername(e) {
    e.preventDefault()
    setUserAlert(null)
    if (!check?.available) return

    setUserBusy(true)
    const { ok, status, data } = await api('/api/account/username', 'PATCH', {
      username: newUsername.trim(),
    })
    setUserBusy(false)

    if (!ok) {
      if (status === 409) setCheck({ available: false, reason: 'taken' })
      setUserAlert({ type: 'danger', text: data.error || 'No se pudo cambiar el usuario' })
      return
    }
    setUser(data.user)
    setNewUsername('')
    setUserAlert({ type: 'success', text: `Tu usuario ahora es ${data.user.username}` })
  }

  async function handlePassword(e) {
    e.preventDefault()
    setPassAlert(null)

    if (newPass.length < 8 || newPass.length > 72) {
      setPassAlert({ type: 'danger', text: 'La contraseña debe tener entre 8 y 72 caracteres' })
      return
    }
    if (newPass !== confirmPass) {
      setPassAlert({ type: 'danger', text: 'Las contraseñas nuevas no coinciden' })
      return
    }

    setPassBusy(true)
    const { ok, data } = await api('/api/account/password', 'PATCH', {
      current_password: currentPass,
      new_password: newPass,
    })
    setPassBusy(false)

    if (!ok) {
      setPassAlert({ type: 'danger', text: data.error || 'No se pudo cambiar la contraseña' })
      return
    }
    setCurrentPass('')
    setNewPass('')
    setConfirmPass('')
    setPassAlert({ type: 'success', text: 'Contraseña actualizada' })
  }

  async function handleDelete(e) {
    e.preventDefault()
    setDeleteAlert(null)

    if (!deletePass) {
      setDeleteAlert({ type: 'danger', text: 'Ingresa tu contraseña para confirmar' })
      return
    }
    if (!window.confirm('¿Eliminar tu cuenta? Esta acción no se puede deshacer.')) return

    setDeleteBusy(true)
    const { ok, data } = await api('/api/account', 'DELETE', { password: deletePass })

    if (!ok) {
      setDeleteBusy(false)
      setDeleteAlert({ type: 'danger', text: data.error || 'No se pudo eliminar la cuenta' })
      return
    }
    router.push('/')
    router.refresh()
  }

  if (!user) return <p className='text-center'>Cargando...</p>

  const checkMessage = !check
    ? null
    : check.checking
      ? 'Comprobando...'
      : check.available
        ? 'Disponible'
        : CHECK_TEXT[check.reason]

  return (
    <div className='width-750'>
      <p className='text-center'>
        Sesión iniciada como <strong>{user.username}</strong> ·{' '}
        <a href={`/user/${user.username}`}>Ver mi perfil</a>
      </p>

      {/* Foto de perfil */}
      <AvatarUploader username={user.username} initialUrl={user.avatar_url} />

      {/* Cambiar nombre de usuario */}
      <form className='form' onSubmit={handleUsername} noValidate>
        <Alert alert={userAlert} />
        <fieldset>
          <legend>Cambiar nombre de usuario</legend>

          <div className='field-group'>
            <label className='top-label' htmlFor='new-username'>Nuevo usuario</label>
            <input
              id='new-username'
              type='text'
              className={`full${check && !check.checking && !check.available ? ' invalid' : ''}`}
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              autoComplete='off'
              maxLength={20}
            />
            {checkMessage && <p className='text-left'>{checkMessage}</p>}
          </div>

          <div className='field-group'>
            <button
              type='submit'
              className='btn-form full'
              disabled={userBusy || !check?.available}
            >
              {userBusy ? 'Guardando...' : 'Cambiar usuario'}
            </button>
          </div>
        </fieldset>
      </form>

      {/* Cambiar contraseña */}
      <form className='form' onSubmit={handlePassword} noValidate>
        <Alert alert={passAlert} />
        <fieldset>
          <legend>Cambiar contraseña</legend>

          <div className='field-group'>
            <label className='top-label' htmlFor='current-password'>Contraseña actual</label>
            <input
              id='current-password'
              type='password'
              className='full'
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
              autoComplete='current-password'
              maxLength={72}
            />
          </div>

          <div className='field-group'>
            <label className='top-label' htmlFor='new-password'>Contraseña nueva</label>
            <input
              id='new-password'
              type='password'
              className='full'
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              autoComplete='new-password'
              maxLength={72}
            />
          </div>

          <div className='field-group'>
            <label className='top-label' htmlFor='confirm-password'>Repetir contraseña nueva</label>
            <input
              id='confirm-password'
              type='password'
              className='full'
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              autoComplete='new-password'
              maxLength={72}
            />
          </div>

          <div className='field-group'>
            <button type='submit' className='btn-form full' disabled={passBusy}>
              {passBusy ? 'Guardando...' : 'Cambiar contraseña'}
            </button>
          </div>
        </fieldset>
      </form>

      {/* Eliminar cuenta */}
      <form className='form' onSubmit={handleDelete} noValidate>
        <Alert alert={deleteAlert} />
        <fieldset>
          <legend>Eliminar cuenta</legend>
          <p>Se borrará tu cuenta de forma permanente. Confirma con tu contraseña.</p>

          <div className='field-group'>
            <label className='top-label' htmlFor='delete-password'>Contraseña</label>
            <input
              id='delete-password'
              type='password'
              className='full'
              value={deletePass}
              onChange={(e) => setDeletePass(e.target.value)}
              autoComplete='current-password'
              maxLength={72}
            />
          </div>

          <div className='field-group'>
            <button type='submit' className='btn-form btn-red full' disabled={deleteBusy}>
              {deleteBusy ? 'Eliminando...' : 'Eliminar mi cuenta'}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
