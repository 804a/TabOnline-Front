import { AlphaTabApi, synth } from '@coderline/alphatab'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError, errorMessage, type TabSummary } from '../api'

function Player({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null)
  const player = useRef<AlphaTabApi | null>(null)
  const [ready, setReady] = useState(false)
  const [rendered, setRendered] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!container.current) return
    const alphaTab = new AlphaTabApi(container.current, {
      core: { fontDirectory: '/font/' },
      player: { enablePlayer: true, soundFont: '/soundfont/sonivox.sf2' },
    })
    player.current = alphaTab
    alphaTab.error.on(() => setFailed(true))
    alphaTab.renderFinished.on(() => setRendered(true))
    alphaTab.playerReady.on(() => setReady(true))
    alphaTab.playerStateChanged.on((event) => setPlaying(event.state === synth.PlayerState.Playing))
    alphaTab.load(url)

    return () => {
      player.current = null
      alphaTab.destroy()
    }
  }, [url])

  return (
    <div className="player">
      <button type="button" disabled={!ready || failed} onClick={() => player.current?.playPause()}>
        {playing ? 'Пауза' : 'Воспроизвести'}
      </button>
      {!rendered && !failed && <p role="status">Загружаем ноты…</p>}
      {failed && <p role="alert" className="error">Не удалось открыть табулатуру. Файл можно скачать.</p>}
      <div className="score" ref={container} />
    </div>
  )
}

function TabDetails({ id }: { id: string }) {
  const [tab, setTab] = useState<TabSummary>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.tab(id, controller.signal).then(setTab).catch((failure) => {
      if (controller.signal.aborted) return
      const missing = failure instanceof ApiError && failure.status === 404
      setError(missing ? 'Табулатура не найдена.' : errorMessage(failure, 'Не удалось загрузить табулатуру.'))
    })
    return () => controller.abort()
  }, [id, attempt])

  return (
    <section className="page page--wide">
      <Link to="/">← В каталог</Link>
      {error && <>
        <p role="alert" className="error">{error}</p>
        <button onClick={() => { setError(''); setAttempt(attempt + 1) }}>Повторить</button>
      </>}
      {!tab && !error && <p role="status">Загружаем табулатуру…</p>}
      {tab && <>
        <h1>{tab.title}</h1>
        {tab.artist && <p>{tab.artist}</p>}
        <a href={api.downloadUrl(tab.id)} download={tab.filename}>Скачать файл</a>
        <Player url={api.downloadUrl(tab.id)} />
      </>}
    </section>
  )
}

export default function Tab() {
  const { id = '' } = useParams()
  if (!/^[1-9]\d{0,18}$/.test(id)) return <p className="page">Табулатура не найдена. <Link to="/">В каталог</Link></p>
  return <TabDetails key={id} id={id} />
}
