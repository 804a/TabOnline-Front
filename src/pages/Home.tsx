import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'

const TabPlayer = lazy(() => import('../components/TabPlayer'))

export default function Home() {
  return (
    <section className="page home">
      <div className="home__intro">
        <h1>Табулатуры <span>Guitar Pro</span></h1>
        <p>Откройте демо или войдите, чтобы сохранить свои табулатуры и сыграть их в плеере.</p>
        <div className="home-actions">
          <Link to="/create" className="button button--primary">
            <span aria-hidden="true">+</span>Загрузить
          </Link>
          <Link to="/account" className="button button--quiet">Войти в аккаунт</Link>
        </div>
      </div>

      <section className="preview" aria-label="Пример табулатуры">
        <Suspense fallback={<p role="status" className="preview__loading">Загружаем ноты…</p>}>
          <TabPlayer url="/song.gp" title="Пример табулатуры" />
        </Suspense>
      </section>
    </section>
  )
}
