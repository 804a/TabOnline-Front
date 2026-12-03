import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, ApiError, errorMessage, type TabPage } from '../api'

interface ResultsProps {
  page: number
  setPage: (page: number) => void
  onSessionExpired: () => void
}

function TabResults({ page, setPage, onSessionExpired }: ResultsProps) {
  const [result, setResult] = useState<TabPage>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.listTabs(page, controller.signal).then(setResult).catch((failure) => {
      if (controller.signal.aborted) return
      if (failure instanceof ApiError && failure.status === 401) {
        onSessionExpired()
        return
      }
      setError(errorMessage(failure, 'Не удалось загрузить ваши табулатуры.'))
    })
    return () => controller.abort()
  }, [page, onSessionExpired, attempt])

  if (error) {
    return <>
      <p className="error" role="alert">{error}</p>
      <button onClick={() => { setError(''); setAttempt(attempt + 1) }}>Повторить</button>
    </>
  }

  if (!result) return <p role="status">Загружаем ваши табулатуры…</p>

  const totalPages = result.page.totalPages
  return <>
    {result.content.length > 0 ? (
      <ul className="tab-list panel">
        {result.content.map((tab) => (
          <li key={tab.id}>
            <Link to={'/tabs/' + tab.id}>
              <span className="file-icon" aria-hidden="true"></span>
              <span className="file-text">{tab.title}{tab.artist && <small>{tab.artist}</small>}</span>
              <span className="file-arrow" aria-hidden="true"></span>
            </Link>
          </li>
        ))}
      </ul>
    ) : (
      <div className="panel empty">
        <p>{page > 0 ? 'На этой странице нет табулатур.' : 'У вас пока нет табулатур.'}</p>
        {page === 0 && <Link className="button button--quiet" to="/create">Загрузить файл</Link>}
      </div>
    )}
    {(totalPages > 1 || page > 0) && (
      <nav className="pagination" aria-label="Страницы моих табулатур">
        <button type="button" disabled={page === 0} onClick={() => setPage(Math.min(page - 1, Math.max(0, totalPages - 1)))}>Назад</button>
        {page < totalPages && <span>Страница {page + 1} из {totalPages}</span>}
        <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Далее</button>
      </nav>
    )}
  </>
}

export default function MyTabs({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [params, setParams] = useSearchParams()
  const rawPage = Number(params.get('page') ?? 0)
  const page = Number.isSafeInteger(rawPage) && rawPage >= 0 && rawPage <= 2_147_483_647 ? rawPage : 0

  return (
    <section className="page">
      <div className="page-heading"><h1>Мои табулатуры</h1></div>
      <TabResults
        key={page}
        page={page}
        setPage={(next) => setParams(next > 0 ? { page: String(next) } : {})}
        onSessionExpired={onSessionExpired}
      />
    </section>
  )
}
