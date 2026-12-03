import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'

const TabPlayer = lazy(() => import('../components/TabPlayer'))

export default function Home() {
  return (
    <section className="page page--wide">
      <h1>Табулатуры Guitar Pro</h1>
      <p>Откройте пример или войдите, чтобы загрузить свои табулатуры.</p>
      <div className="home-actions">
        <Link to="/create" className="primary-link">Загрузить</Link>
        <Link to="/account">Войти в аккаунт</Link>
      </div>
      <section className="preview" aria-label="Пример табулатуры">
        <h2>Пример табулатуры</h2>
        <Suspense fallback={<p role="status">Загружаем ноты…</p>}>
          <TabPlayer url="/song.gp" />
        </Suspense>
      </section>
    </section>
  )
}
