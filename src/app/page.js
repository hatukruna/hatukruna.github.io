import fs from 'fs'
import path from 'path'

import custom from './page.module.css'
import WelcomePage from '@/components/WelcomePage'
import PostFeed from '@/components/PostFeed'

export default function Home() {

  const filepath = path.join(process.cwd(), 'src', 'pages', 'welcome.json')
  const data = JSON.parse(fs.readFileSync(filepath, 'utf8'))

  // WelcomePage muestra la bienvenida si no hay sesión y, si la hay,
  // muestra lo que va dentro: el feed de posts con sus comentarios
  return <WelcomePage data={data}>
    <div className='container'>
      <div className='content format'>
        <h2 className={custom.title}>Publicaciones</h2>
        <br></br>
        <PostFeed />
      </div>
    </div>
  </WelcomePage>

}