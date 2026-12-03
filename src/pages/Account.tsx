import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, ApiError, errorMessage, type Profile } from '../api'

interface Props {
  user: Profile | null
  onSessionChange: (user: Profile | null) => void
}

export default function Account({ user, onSessionChange }: Props) {
  const [registering, setRegistering] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const login = String(new FormData(event.currentTarget).get('login'))

    setError('')
    setNotice('')
    setPending(true)
    try {
      if (registering) {
        await api.register(login, password)
        setRegistering(false)
        setNotice('Аккаунт создан. Введите пароль, чтобы войти.')
        setPassword('')
      } else {
        const profile = await api.login(login, password)
        setPassword('')
        onSessionChange(profile)
        const from = location.state?.from
        navigate(typeof from === 'string' ? from : '/my-tabs', { replace: true })
      }
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : undefined
      if (status === 401) setError('Неверный логин или пароль.')
      else if (status === 409) setError('Этот логин уже занят.')
      else if (status === 400) {
        setError('Проверьте логин и пароль. Пароль должен занимать не более 72 байт.')
      } else setError(errorMessage(failure, 'Не удалось выполнить запрос.'))
    } finally {
      setPending(false)
    }
  }

  async function logout() {
    setError('')
    setPending(true)
    try {
      await api.logout()
      onSessionChange(null)
      navigate('/', { replace: true })
    } catch (failure) {
      setError(errorMessage(failure, 'Не удалось выйти из аккаунта.'))
    } finally {
      setPending(false)
    }
  }

  if (user) {
    return (
      <section className="page page--narrow">
        <div className="panel form-panel">
          <h1>Мой аккаунт</h1>
          <p>Логин <strong>{user.login}</strong></p>
          <button type="button" disabled={pending} onClick={logout}>Выйти</button>
          {error && <p role="alert" className="error">{error}</p>}
        </div>
      </section>
    )
  }

  return (
    <section className="page page--narrow">
      <div className="panel form-panel">
        <h1>{registering ? 'Регистрация' : 'Вход'}</h1>
        <form className="form" onSubmit={submit}>
          <label>
            Логин
            <input
              name="login" autoComplete="username" autoCapitalize="none" spellCheck={false}
              aria-describedby={registering ? 'login-rules' : undefined}
              readOnly={pending} pattern={registering ? '[A-Za-z0-9._\\-]{3,32}' : undefined} required
            />
          </label>
          {registering && <small id="login-rules">3–32 символа. Латиница, цифры, точка, дефис или подчёркивание.</small>}
          <label>
            Пароль
            <input
              name="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)}
              autoComplete={registering ? 'new-password' : 'current-password'}
              aria-describedby={registering ? 'password-rules' : undefined}
              minLength={registering ? 8 : undefined} readOnly={pending} required
            />
          </label>
          {registering && <small id="password-rules">От 8 символов, максимум 72 байта.</small>}
          <button type="submit" disabled={pending}>{registering ? 'Зарегистрироваться' : 'Войти'}</button>
        </form>
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert" className="error">{error}</p>}
        <button type="button" className="secondary" disabled={pending} onClick={() => {
          setError('')
          setNotice('')
          setPassword('')
          setRegistering(!registering)
        }}>
          {registering ? 'У меня есть аккаунт' : 'Создать аккаунт'}
        </button>
      </div>
    </section>
  )
}
