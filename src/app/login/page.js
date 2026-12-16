import LoginForm from '@/components/LoginForm'

export const metadata = {
  title: 'Página de sesión',
  description: 'Inicia sesión en Hatuk.',
}

export default async function Login() {
  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Entrar</h3>
        <LoginForm />
      </div>
    </div>
  )
}