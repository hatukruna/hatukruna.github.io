import ResetPasswordForm from '@/components/ResetPasswordForm'

export const metadata = {
  title: 'Reset password',
  description: 'Choose a new password for your Hatuk account.',
  // El enlace lleva un token: que no se indexe ni se envíe como referrer
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default async function ResetPassword({ searchParams }) {
  const { token } = await searchParams

  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Reset password</h3>
        <ResetPasswordForm token={typeof token === 'string' ? token : ''} />
      </div>
    </div>
  )
}
