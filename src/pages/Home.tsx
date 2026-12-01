import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, errorMessage, type TabPage } from '../api'

interface CatalogProps {
  query: string
  page: number
  setPage: (page: number) => void
}

function CatalogResults({ query, page, setPage }: CatalogProps) {
  const [result, setResult] = useState<TabPage>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.listTabs(query, page, controller.signal).then(setResult).catch((failure) => {
      if (!controller.signal.aborted) setError(errorMessage(failure, 'Не удалось загрузить каталог.'))
    })
    return () => controller.abort()
  }, [query, page, attempt])

  if (error) {
    return <>
      <p className="error" role="alert">{error}</p>
      <button onClick={() => { setError(''); setAttempt(attempt + 1) }}>Повторить</button>
    </>
  }

  if (!result) return <p role="status">Загружаем каталог…</p>

  const totalPages = result.page.totalPages
  return <>
    {result.content.length > 0 ? (
      <ul className="catalog">
        {result.content.map((tab) => (
          <li key={tab.id}>
            <Link to={`/tabs/${tab.id}`}>{tab.title}</Link>
            {tab.artist && <span>{tab.artist}</span>}
          </li>
        ))}
      </ul>
    ) : <p>{query ? 'По этому запросу ничего не найдено.' : 'Здесь нет табулатур.'}</p>}
    {(totalPages > 1 || page > 0) && (
      <nav className="pagination" aria-label="Страницы каталога">
        <button type="button" disabled={page === 0} onClick={() => setPage(Math.min(page - 1, Math.max(0, totalPages - 1)))}>Назад</button>
        {page < totalPages && <span>Страница {page + 1} из {totalPages}</span>}
        <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Далее</button>
      </nav>
    )}
  </>
}

export default function Home() {
  const [params, setParams] = useSearchParams()
  const query = params.get('query') ?? ''
  const rawPage = Number(params.get('page') ?? 0)
  const page = Number.isSafeInteger(rawPage) && rawPage >= 0 && rawPage <= 2_147_483_647 ? rawPage : 0

  function goTo(nextQuery: string, nextPage = 0) {
    if (nextQuery === query && nextPage === page) return
    setParams({ ...(nextQuery && { query: nextQuery }), ...(nextPage > 0 && { page: String(nextPage) }) })
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    goTo(String(new FormData(event.currentTarget).get('query')).trim())
  }

  return (
    <section className="page page--wide">
      <h1>Каталог табулатур</h1>
      <form className="search" onSubmit={search}>
        <label>
          Название или исполнитель
          <input key={query} type="search" name="query" defaultValue={query} />
        </label>
        <button type="submit">Найти</button>
      </form>
      <CatalogResults key={JSON.stringify([query, page])} query={query} page={page} setPage={(next) => goTo(query, next)} />
    </section>
  )
}
