import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { api, type Profile } from './api'
import Header from './components/Header'
import Account from './pages/Account'
import Create from './pages/Create'
import Home from './pages/Home'

const Tab = lazy(() => import('./pages/Tab'))

function App() {
  const [user, setUser] = useState<Profile | null>()
  const [sessionError, setSessionError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const location = useLocation()

  useEffect(() => {
    const controller = new AbortController()
    api.me(controller.signal).then(setUser).catch(() => {
      if (!controller.signal.aborted) setSessionError(true)
    })
    return () => controller.abort()
  }, [attempt])

  const sessionStatus = sessionError ? (
    <section className="page">
      <p role="alert">Не удалось проверить вход. Проверьте соединение и повторите попытку.</p>
      <button onClick={() => { setSessionError(false); setAttempt(attempt + 1) }}>Повторить</button>
    </section>
  ) : <p className="page" role="status">Проверяем вход…</p>

  return (
    <div className="app">
      <Header signedIn={Boolean(user)} />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tabs/:id" element={
            <Suspense fallback={<p className="page" role="status">Загружаем табулатуру…</p>}>
              <Tab />
            </Suspense>
          } />
          <Route
            path="/create"
            element={user === undefined ? sessionStatus : user ? (
              <Create onSessionExpired={() => setUser(null)} />
            ) : <Navigate to="/account" state={{ from: location.pathname }} replace />}
          />
          <Route
            path="/account"
            element={user === undefined ? sessionStatus : <Account user={user} onSessionChange={setUser} />}
          />
          <Route path="*" element={<p className="page">Страница не найдена. <Link to="/">В каталог</Link></p>} />
        </Routes>
      </main>
    </div>
  )
}

export default App
