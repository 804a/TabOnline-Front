import { AlphaTabApi, synth } from '@coderline/alphatab'
import { useEffect, useRef, useState } from 'react'

export default function TabPlayer({ url }: { url: string }) {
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
      {failed && <p role="alert" className="error">Не удалось открыть табулатуру.</p>}
      <div className="score" ref={container} />
    </div>
  )
}
