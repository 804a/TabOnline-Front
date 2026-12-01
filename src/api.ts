export interface Profile {
  login: string
}

export interface TabSummary {
  id: number
  filename: string
  title: string
  artist: string | null
  uploadedAt: string | null
}

export interface TabPage {
  content: TabSummary[]
  page: { number: number; totalPages: number; totalElements: number; size: number }
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`HTTP ${status}`)
    this.status = status
  }
}

async function request(path: string, options?: RequestInit) {
  const response = await fetch(`/api${path}`, { credentials: 'same-origin', ...options })
  if (!response.ok) throw new ApiError(response.status)
  return response
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await request(path, { signal })
  return response.json()
}

async function post(path: string, body?: BodyInit, contentType?: string) {
  const csrf = await get<{ headerName: string; token: string }>('/auth/csrf')
  const headers = new Headers({ [csrf.headerName]: csrf.token })
  if (contentType) headers.set('Content-Type', contentType)
  return request(path, { method: 'POST', headers, body })
}

export const api = {
  async me(signal?: AbortSignal) {
    try {
      return await get<Profile>('/auth/me', signal)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null
      throw error
    }
  },

  async register(login: string, password: string) {
    await post('/auth/register', JSON.stringify({ login, password }), 'application/json')
  },

  async login(login: string, password: string) {
    await post('/auth/login', new URLSearchParams({ login, password }))
    return get<Profile>('/auth/me')
  },

  async logout() {
    await post('/auth/logout')
  },

  listTabs(query: string, page: number, signal: AbortSignal) {
    const params = new URLSearchParams({ query, page: String(page), size: '10' })
    return get<TabPage>(`/tabs?${params}`, signal)
  },

  tab(id: string, signal: AbortSignal) {
    return get<TabSummary>(`/tabs/${encodeURIComponent(id)}`, signal)
  },

  downloadUrl(id: number) {
    return `/api/tabs/${id}/download`
  },

  async upload(form: FormData): Promise<{ id: number }> {
    const response = await post('/tabs/upload', form)
    return response.json()
  },
}

export function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 403) {
    return 'Сессия изменилась. Повторите действие.'
  }
  if (!(error instanceof ApiError) || error.status >= 500) {
    return 'Не удалось связаться с сервером. Попробуйте ещё раз.'
  }
  return fallback
}
