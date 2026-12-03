import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../api'

const maxFileSize = 10 * 1024 * 1024

export default function Create({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const file = form.get('file')
    if (!(file instanceof File) || file.size === 0 || file.size > maxFileSize) {
      setError('Выберите непустой файл размером до 10 МБ.')
      return
    }

    setError('')
    setPending(true)
    try {
      const { id } = await api.upload(form)
      navigate(`/tabs/${id}`)
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) onSessionExpired()
      else if (failure instanceof ApiError && failure.status === 413) setError('Файл превышает 10 МБ.')
      else setError(errorMessage(failure, 'Проверьте название, исполнителя и файл.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="page page--narrow">
      <div className="panel form-panel">
        <h1>Загрузить табулатуру</h1>
        <form className="form" onSubmit={upload}>
          <label className="file-field">
            Файл Guitar Pro
            <input name="file" type="file" accept=".gp,.gp3,.gp4,.gp5,.gpx" required />
            <small>.gp, .gp3, .gp4, .gp5, .gpx · до 10 МБ</small>
          </label>
          <label>Название (необязательно)<input name="title" maxLength={255} placeholder="Имя файла по умолчанию" /></label>
          <label>Исполнитель (необязательно)<input name="artist" maxLength={255} /></label>
          <button type="submit" disabled={pending}>{pending ? 'Загружаем…' : 'Загрузить'}</button>
        </form>
        {error && <p role="alert" className="error">{error}</p>}
      </div>
    </section>
  )
}
