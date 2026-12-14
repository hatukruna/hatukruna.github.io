import UserProfile from '@/components/UserProfile'

export async function generateMetadata({ params }) {
  const { slug } = await params
  return {
    title: `${slug} | Hatuc`,
    description: `Perfil de ${slug} en la comunidad Hatuc.`,
  }
}

export default async function UserPage({ params }) {
  const { slug } = await params

  return (
    <div className='container'>
      <div className='content'>
        <h3 className='page-title text-center'>Perfil</h3>
        <UserProfile slug={slug} />
      </div>
    </div>
  )
}
