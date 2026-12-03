import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { api, type Profile } from './api'
import Header from './components/Header'
import Account from './pages/Account'
import Create from './pages/Create'
import Home from './pages/Home'
import MyTabs from './pages/MyTabs'

const Tab = lazy(() => import('./pages/Tab'))

function App() {
  const [user, setUser] = useState<Profile | null>()
  const [sessionError, setSessionError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const location = useLocation()
  const expireSession = useCallback(() => setUser(null), [])

  useEffect(() => {
    const controller = new AbortController()
    api.me(controller.signal).then(setUser).catch(() => {
      if (!controller.signal.aborted) setSessionError(true)
    })
    return () => controller.abort()
  }, [attempt])

  const sessionStatus = sessionError ? (
    <section className="page">
      <p role="alert">Сервер TabOnline недоступен. Проверьте запуск бэкенда и повторите попытку.</p>
      <button onClick={() => { setSessionError(false); setAttempt(attempt + 1) }}>Повторить</button>
    </section>
  ) : <p className="page" role="status">Проверяем вход…</p>

  function renderPrivate(page: ReactNode) {
    if (user === undefined) return sessionStatus
    if (user) return page
    return <Navigate to="/account" state={{ from: location.pathname + location.search }} replace />
  }

  return (
    <div className="app">
      <Header signedIn={Boolean(user)} />
      <main>
        <Routes>
          <Route path="/" element={user ? <Navigate to="/my-tabs" replace /> : <Home />} />
          <Route path="/my-tabs" element={renderPrivate(<MyTabs onSessionExpired={expireSession} />)} />
          <Route path="/create" element={renderPrivate(<Create onSessionExpired={expireSession} />)} />
          <Route path="/tabs/:id" element={renderPrivate(
            <Suspense fallback={<p className="page" role="status">Загружаем табулатуру…</p>}>
              <Tab onSessionExpired={expireSession} />
            </Suspense>,
          )} />
          <Route
            path="/account"
            element={user === undefined ? sessionStatus : <Account user={user} onSessionChange={setUser} />}
          />
          <Route path="*" element={<p className="page">Страница не найдена. <Link to="/">На главную</Link></p>} />
        </Routes>
      </main>
    </div>
  )
}

export default App
