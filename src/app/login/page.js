import LoginForm from '@/components/LoginForm'

export const metadata = {
  title: 'Login page',
  description: 'Sign in to community Hatuc.',
}

export default async function Login() {
  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Login form</h3>
        <LoginForm />
      </div>
    </div>
  )
}
