import { expect, test, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const fixture = 'public/song.gp'
const password = 'Test-Guitar-2419'

async function csrf(request: APIRequestContext) {
  const response = await request.get('/api/auth/csrf')
  expect(response.ok()).toBe(true)
  const { headerName, token } = await response.json()
  return { [headerName]: token }
}

async function signIn(request: APIRequestContext, login: string) {
  expect((await request.post('/api/auth/register', {
    headers: await csrf(request),
    data: { login, password },
  })).status()).toBe(201)
  expect((await request.post('/api/auth/login', {
    headers: await csrf(request),
    form: { login, password },
  })).status()).toBe(204)
}

test('гостевой пример работает при недоступном API', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.route('**/api/**', (route) => route.fulfill({ status: 502 }))
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Пример табулатуры' })).toBeVisible()
  await expect(page.getByRole('banner').getByRole('link', { name: 'Войти', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Мои табулатуры' })).toBeVisible()
  await expect(page.locator('main').getByRole('link', { name: 'Загрузить' })).toBeVisible()
  await expect(page.getByText('Загружаем ноты…')).toBeHidden({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: 'Воспроизвести' })).toBeEnabled({ timeout: 15_000 })
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('пользователь загружает, открывает и скачивает свой файл, чужие аккаунты его не видят', async ({ page, browser, baseURL }) => {
  const login = 'tab-' + randomUUID().slice(0, 12)

  await page.goto('/')
  await page.locator('main').getByRole('link', { name: 'Загрузить' }).click()
  await expect(page).toHaveURL(/\/account$/)
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await page.getByLabel('Логин').fill(login)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click()
  await expect(page.getByRole('status')).toHaveText(/Аккаунт создан/)

  await page.getByLabel('Пароль').fill('bad-password')
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Неверный логин или пароль.')
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page).toHaveURL(/\/create$/)
  expect((await page.context().cookies()).find(({ name }) => name === 'TABONLINE_SESSION')?.httpOnly).toBe(true)

  await page.getByLabel('Файл Guitar Pro').setInputFiles(fixture)
  await page.getByRole('button', { name: 'Загрузить', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'song.gp' })).toBeVisible()
  const detailsUrl = page.url()
  const fileApi = '/api' + new URL(detailsUrl).pathname
  await expect(page.getByText('Загружаем ноты…')).toBeHidden({ timeout: 15_000 })
  await expect(page.getByRole('alert')).toHaveCount(0)

  const play = page.getByRole('button', { name: 'Воспроизвести' })
  await expect(play).toBeEnabled({ timeout: 15_000 })
  await play.click()
  const pause = page.getByRole('button', { name: 'Пауза' })
  await expect(pause).toBeEnabled()
  await pause.click()
  await expect(play).toBeEnabled()

  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Скачать файл' }).click()
  const download = await downloadEvent
  expect(download.suggestedFilename()).toBe('song.gp')
  expect(await readFile(await download.path())).toEqual(await readFile(fixture))

  await page.getByRole('navigation').getByRole('link', { name: 'Мои табулатуры' }).click()
  await page.reload()
  await expect(page.getByRole('link', { name: 'song.gp' })).toBeVisible()
  await page.getByRole('link', { name: 'Мой аккаунт' }).click()
  await expect(page.getByText(login, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Выйти' }).click()
  await expect(page.getByRole('heading', { name: 'Пример табулатуры' })).toBeVisible()
  expect((await page.request.get('/api/tabs')).status()).toBe(401)
  expect((await page.request.get(fileApi + '/download')).status()).toBe(401)
  await page.goto(detailsUrl)
  await expect(page).toHaveURL(/\/account$/)

  const other = await browser.newPage({ baseURL })
  try {
    await signIn(other.request, 'other-' + randomUUID().slice(0, 12))
    expect((await other.request.get(fileApi)).status()).toBe(404)
    expect((await other.request.get(fileApi + '/download')).status()).toBe(404)
    await other.goto('/my-tabs')
    await expect(other.getByText('У вас пока нет табулатур.')).toBeVisible()
    await other.goto(detailsUrl)
    await expect(other.getByRole('alert')).toHaveText('Табулатура не найдена.')
  } finally {
    await other.close()
  }
})

test('личный список разбит на страницы', async ({ page }) => {
  const login = 'page-' + randomUUID().slice(0, 12)
  await signIn(page.request, login)
  const headers = await csrf(page.request)
  const buffer = await readFile(fixture)

  for (let song = 1; song <= 11; song++) {
    const response = await page.request.post('/api/tabs/upload', {
      headers,
      multipart: {
        title: 'Track ' + String(song).padStart(2, '0'),
        file: { name: 'song.gp', mimeType: 'application/octet-stream', buffer },
      },
    })
    expect(response.ok()).toBe(true)
  }

  await page.goto('/')
  await expect(page).toHaveURL(/\/my-tabs$/)
  const list = page.getByRole('list')
  await expect(list.getByRole('link')).toHaveCount(10)
  await expect(list.getByRole('link').first()).toHaveText('Track 11')
  await page.getByRole('button', { name: 'Далее' }).click()
  await expect(page.getByText('Страница 2 из 2')).toBeVisible()
  await expect(list.getByRole('link')).toHaveCount(1)
  await expect(list.getByRole('link')).toHaveText('Track 01')
  await page.goBack()
  await expect(page.getByText('Страница 1 из 2')).toBeVisible()
  await expect(list.getByRole('link')).toHaveCount(10)
})
