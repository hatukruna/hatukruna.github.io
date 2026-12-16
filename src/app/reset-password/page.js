import ResetPasswordForm from '@/components/ResetPasswordForm'

export const metadata = {
  title: 'Restaurar contraseña',
  description: 'Escoje una nueva contraseña para tu cuenta.',
  // El enlace lleva un token: que no se indexe ni se envíe como referrer
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default async function ResetPassword({ searchParams }) {
  const { token } = await searchParams

  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Restaurar contraseña</h3>
        <ResetPasswordForm token={typeof token === 'string' ? token : ''} />
      </div>
    </div>
  )
}
