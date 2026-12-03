import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError, errorMessage, type TabSummary } from '../api'
import TabPlayer from '../components/TabPlayer'

function TabDetails({ id, onSessionExpired }: { id: string; onSessionExpired: () => void }) {
  const [tab, setTab] = useState<TabSummary>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.tab(id, controller.signal).then(setTab).catch((failure) => {
      if (controller.signal.aborted) return
      if (failure instanceof ApiError && failure.status === 401) {
        onSessionExpired()
        return
      }
      const missing = failure instanceof ApiError && failure.status === 404
      setError(missing ? 'Табулатура не найдена.' : errorMessage(failure, 'Не удалось загрузить табулатуру.'))
    })
    return () => controller.abort()
  }, [id, attempt, onSessionExpired])

  return (
    <section className="page page--detail">
      <Link className="text-link" to="/my-tabs">← Мои табулатуры</Link>
      {error && <>
        <p role="alert" className="error">{error}</p>
        <button onClick={() => { setError(''); setAttempt(attempt + 1) }}>Повторить</button>
      </>}
      {!tab && !error && <p role="status">Загружаем табулатуру…</p>}
      {tab && <>
        <div className="page-heading">
          <div>
            <h1>{tab.title}</h1>
            {tab.artist && <p>{tab.artist}</p>}
          </div>
          <a className="button button--quiet" href={api.downloadUrl(tab.id)} download={tab.filename}>Скачать файл</a>
        </div>
        <TabPlayer url={api.downloadUrl(tab.id)} />
      </>}
    </section>
  )
}

export default function Tab({ onSessionExpired }: { onSessionExpired: () => void }) {
  const { id = '' } = useParams()
  if (!/^[1-9]\d{0,18}$/.test(id)) return <p className="page">Табулатура не найдена. <Link to="/my-tabs">Мои табулатуры</Link></p>
  return <TabDetails key={id} id={id} onSessionExpired={onSessionExpired} />
}
