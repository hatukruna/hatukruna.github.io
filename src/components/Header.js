'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import navbar from '@/menus/navbar.json'
import LogoutButton from './LogoutButton'

export default function Header(){

    const [ toggle, setToggle ] = useState(false)
    const [ auth, setAuth ] = useState('loading') // 'loading' | 'in' | 'out'
    const pathname = usePathname()

    // El Header vive en el layout y no se vuelve a montar al navegar, así que
    // la sesión se vuelve a comprobar en cada cambio de ruta. Así se actualiza
    // solo después de iniciar sesión, registrarse o salir.
    useEffect(() => {
        let cancelled = false
        setToggle(false) // cierra el menú móvil al navegar

        fetch('/api/account', { cache: 'no-store' })
            .then((res) => { if (!cancelled) setAuth(res.ok ? 'in' : 'out') })
            .catch(() => { if (!cancelled) setAuth('out') })

        return () => { cancelled = true }
    }, [pathname])

    return <div id='header'>
        <div className='content format'>
            <div className='navbar'>
                <div className='nav-brand'>
                    <Link title='Hatuk' href='/'><img style={{width:60}} src='/logo.svg'></img></Link>
                </div>
                <div className='nav-side navbar-menu right'>
                  <label id='menu-toggle'>
                        <button className="menu-btn" onClick={() => setToggle(toggle ? false : true)}>
                            <div></div>
                            <div></div>
                            <div></div>
                        </button>
                    </label>
                </div>
                <div className={toggle ? "nav-side navbar-toggle show" : "nav-side navbar-toggle"}>
                    <ul className="menu">
                      {auth === 'out' && (
                        <>
                          <li><Link href={'/login'}>Iniciar sesión</Link></li>
                          <li><Link href={'/register'}>Registrarse</Link></li>
                        </>
                      )}
                      {auth === 'in' && (
                        <>
                          <li><Link href={'/account'}>Mi cuenta</Link></li>
                          <li><LogoutButton label='Salir' /></li>
                        </>
                      )}
                    </ul>
                </div>
            </div>
        </div>
    </div>

}