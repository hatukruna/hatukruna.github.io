import Link from 'next/link'
import PostDetail from '@/components/PostDetail'

export const metadata = {
  title: 'Post | Hatuk',
  description: 'Publicación de la comunidad Hatuk.',
}

export default async function PostPage({ params }) {
  const { id } = await params

  return (
    <div className='container'>
      <div className='content'>
        <div className='width-750'>
          <p><Link href='/'>← Volver al inicio</Link></p>
          <PostDetail id={id} />
        </div>
      </div>
    </div>
  )
}
