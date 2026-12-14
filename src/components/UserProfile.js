'use client'

import { useEffect, useState } from 'react'
import PostFeed from '@/components/PostFeed'

export default function UserProfile({ slug }) {
  const [state, setState] = useState({ status: 'loading' })

  useEffect(() => {
    let cancelled = false

    fetch(`/api/user/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (cancelled) return
        if (res.ok) setState({ status: 'ok', user: data.user })
        else setState({ status: res.status === 404 ? 'notfound' : 'error' })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' })
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  if (state.status === 'loading') return <p className='text-center'>Cargando...</p>

  if (state.status === 'notfound') {
    return (
      <div className='alert-box type-warning width-750' role='alert'>
        <p className='text'>Este usuario no existe.</p>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className='alert-box type-danger width-750' role='alert'>
        <p className='text'>No se pudo cargar el perfil.</p>
      </div>
    )
  }

  const date = new Date(state.user.created_at).toLocaleDateString('es', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className='width-750'>
      <div className='box'>
        <h3 className='box-title'>{state.user.username}</h3>
        <p className='box-text'>Miembro desde el {date}</p>
      </div>

      <h3 className='box'>Publicaciones</h3>
      {/* En el perfil propio muestra el formulario y el botón Editar */}
      <PostFeed userId={state.user.id} />
    </div>
  )
}
