import AccountManager from '@/components/AccountManager'

export const metadata = {
  title: 'Account manager',
  description: 'Manage your Hatuc account.',
}

export default async function Account() {
  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Account manager</h3>
        <AccountManager />
      </div>
    </div>
  )
}
