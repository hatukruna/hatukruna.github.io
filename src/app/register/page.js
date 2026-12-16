import RegisterForm from '@/components/RegisterForm'

export const metadata = {
  title: 'Página de registro',
  description: 'Aquí puedes unirte a la comunidad.',
}

export default async function Home() {
  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Registrarte</h3>
        <RegisterForm />
      </div>
    </div>
  )
}