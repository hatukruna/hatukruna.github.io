'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

const SITE_NAME = 'Hatuk'
const BRAND = 'rgba(33, 36, 80, 0.742)' // mismo color que .card .btn-buy en custom.css

// Solo los retoques que base.css y custom.css no cubren
const styles = {
  hero: { padding: '30px 0 50px 0' },
  logo: { width: '60%', maxWidth: 320 },
  headline: {
    fontSize: 'clamp(32px, 5vw, 52px)',
    lineHeight: 1.15,
    fontWeight: 800,
    padding: '10px 3px',
  },
  subline: { padding: '10px 3px 20px 3px' },
  cta: { maxWidth: 360 },
  ctaButton: { marginBottom: 10 },
  outline: {
    background: 'transparent',
    color: BRAND,
    border: `2px solid ${BRAND}`,
    padding: 13,
  },
  small: { fontSize: 14, color: '#656565' },
}

const features = [
  {
    title: 'Publica tus ideas',
    text: 'Comparte lo que piensas con toda la comunidad en un par de líneas.',
  },
  {
    title: 'Comenta y responde',
    text: 'Entra en la conversación y comenta lo que publican los demás.',
  },
  {
    title: 'Forma parte de la comunidad',
    text: `Crea tu perfil en ${SITE_NAME} y empieza a participar hoy mismo.`,
  },
]

// Con sesión iniciada muestra `children` (el contenido normal del inicio);
// sin sesión muestra la bienvenida.
export default function WelcomePage({ children }) {
  const [auth, setAuth] = useState('loading') // 'loading' | 'in' | 'out'

  useEffect(() => {
    let cancelled = false

    fetch('/api/account', { cache: 'no-store' })
      .then((res) => { if (!cancelled) setAuth(res.ok ? 'in' : 'out') })
      .catch(() => { if (!cancelled) setAuth('out') })

    return () => { cancelled = true }
  }, [])

  // Mientras se comprueba la sesión no se muestra nada, para que no
  // parpadee la pantalla equivocada
  if (auth === 'loading') return null
  if (auth === 'in') return <>{children}</>

  return (
    <div className='container'>
      <div className='content'>
        <div className='row' style={styles.hero}>
          <div className='col-6 text-center'>
            <img src='/logo.svg' alt={SITE_NAME} style={styles.logo} />
          </div>
          
          <div className='col-6'>
            <h1 style={styles.headline}>Shamuychi Kichwa Shimi Rimari</h1>
            <h3 style={styles.subline}>Te damos la bienvenida a {SITE_NAME}. Únete hoy.</h3>

            <div className='card' style={styles.cta}>
              <Link href='/register' className='btn-buy' style={styles.ctaButton}>
                Crear cuenta
              </Link>

              <p className='text-center' style={styles.small}>¿Ya tienes una cuenta?</p>

              <Link href='/login' className='btn-buy' style={{ ...styles.ctaButton, ...styles.outline }}>
                Iniciar sesión
              </Link>

              <p className='text-center' style={styles.small}>
                <Link href='/forgot-password'>¿Olvidaste tu contraseña?</Link>
              </p>
            </div>
          </div>
        </div>

        <hr />

        <div className='row'>
          {features.map((feature) => (
            <div className='col-4' key={feature.title}>
              <div className='box'>
                <h3 className='box-title'>{feature.title}</h3>
                <p className='box-text'>{feature.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}