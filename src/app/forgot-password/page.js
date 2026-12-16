import ForgotPasswordForm from '@/components/ForgotPasswordForm'

export const metadata = {
  title: 'Forgot password',
  description: 'Recover access to your Hatuc account.',
}

export default async function ForgotPassword() {
  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Olvidé mi contraseña</h3>
        <ForgotPasswordForm />
      </div>
    </div>
  )
}
