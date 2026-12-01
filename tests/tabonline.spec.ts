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

test('регистрация, вход, загрузка, плеер, скачивание, выход', async ({ page, browser }) => {
  const login = `tab-${randomUUID().slice(0, 12)}`
  const title = `Test song ${login}`
  const artist = `Test artist ${login}`

  await page.goto('/create')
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

  await page.getByLabel('Название').fill(title)
  await page.getByLabel('Исполнитель').fill(artist)
  await page.getByLabel('Файл Guitar Pro').setInputFiles(fixture)
  await page.getByRole('button', { name: 'Загрузить', exact: true }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  const detailsUrl = page.url()
  await expect(page.getByText('Загружаем ноты…')).toBeHidden({ timeout: 15_000 })
  await expect(page.getByRole('alert')).toHaveCount(0)

  const play = page.getByRole('button', { name: 'Воспроизвести' })
  await expect(play).toBeEnabled({ timeout: 15_000 })
  await play.click()
  const pause = page.getByRole('button', { name: 'Пауза' })
  await expect(pause).toBeEnabled()
  await pause.click()
  await expect(play).toBeEnabled()

  await page.getByRole('link', { name: 'Мой аккаунт' }).click()
  await page.reload()
  await expect(page.getByText(login, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Выйти' }).click()
  await expect(page.getByRole('heading', { name: 'Вход', exact: true })).toBeVisible()
  expect((await page.request.get('/api/auth/me')).status()).toBe(401)
  await page.goto('/create')
  await expect(page).toHaveURL(/\/account$/)

  const guest = await browser.newPage()
  try {
    await guest.goto('/')
    await guest.getByLabel('Название или исполнитель').fill(artist.toUpperCase())
    await guest.getByRole('button', { name: 'Найти' }).click()
    await guest.getByRole('link', { name: title, exact: true }).click()
    await expect(guest).toHaveURL(detailsUrl)
    const downloadEvent = guest.waitForEvent('download')
    await guest.getByRole('link', { name: 'Скачать файл' }).click()
    const download = await downloadEvent
    expect(download.suggestedFilename()).toBe('song.gp')
    expect(await readFile(await download.path())).toEqual(await readFile(fixture))
  } finally {
    await guest.close()
  }
})

test('публичный каталог использует серверную пагинацию', async ({ page, request }) => {
  const login = `pg-${randomUUID().slice(0, 12)}`
  expect((await request.post('/api/auth/register', {
    headers: await csrf(request),
    data: { login, password },
  })).status()).toBe(201)
  expect((await request.post('/api/auth/login', {
    headers: await csrf(request),
    form: { login, password },
  })).status()).toBe(204)

  const headers = await csrf(request)
  for (let song = 1; song <= 11; song++) {
    const response = await request.post('/api/tabs/upload', {
      headers,
      multipart: {
        title: `Track ${String(song).padStart(2, '0')}`,
        artist: login,
        file: { name: 'song.gp', mimeType: 'application/octet-stream', buffer: await readFile(fixture) },
      },
    })
    expect(response.ok()).toBe(true)
  }

  await page.goto(`/?query=${login}`)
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
