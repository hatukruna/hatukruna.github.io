import AccountManager from '@/components/AccountManager'

export const metadata = {
  title: 'Gestión de cuenta',
  description: 'Gestiona tu cuenta personal.',
}

export default async function Account() {
  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Opciones de cuenta</h3>
        <AccountManager />
      </div>
    </div>
  )
}
