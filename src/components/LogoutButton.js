'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

// Se renderiza como <a> para que herede los estilos de tu menú (#header .menu li a)
export default function LogoutButton({ className = '', label = 'Cerrar sesión' }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleLogout(e) {
    e.preventDefault()
    if (loading) return
    setLoading(true)

    try {
      const res = await fetch('/api/logout', { method: 'POST' })
      if (res.ok) {
        router.push('/login')
        router.refresh() // vuelve a renderizar los componentes de servidor sin sesión
        return
      }
    } catch {
      // error de red: se cae al finally y se deja reintentar
    }
    setLoading(false)
  }

  return (
    <a href='/login' className={className} onClick={handleLogout} aria-disabled={loading}>
      {loading ? 'Saliendo...' : label}
    </a>
  )
}