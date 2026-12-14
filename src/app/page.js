import custom from './page.module.css'
import WelcomePage from '@/components/WelcomePage'
import PostFeed from '@/components/PostFeed'

export default function Home() {

  // WelcomePage muestra la bienvenida si no hay sesión y, si la hay,
  // muestra lo que va dentro: el feed de posts con sus comentarios
  return <WelcomePage>
    <div className='container'>
      <div className='content'>
        <h2 className={custom.title}>Publicaciones</h2>
        <br></br>
        <PostFeed />
      </div>
    </div>
  </WelcomePage>

}
