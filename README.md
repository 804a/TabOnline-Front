# TabOnline Front

React-интерфейс для просмотра и воспроизведения файлов Guitar Pro. На главной есть демо. После входа доступен личный список табулатур.

## Запуск вместе с сервером

Положите TabOnline-Front и TabOnline-Back рядом. В папке TabOnline-Back выполните `docker compose up --build -d --wait --wait-timeout 240`.

Откройте http://127.0.0.1:5173/. Инструкции для Windows, macOS и Linux лежат в папке `docs` репозитория TabOnline-Back.

Устройство интерфейса и версии модулей описаны в docs/FRONTEND.txt.

## Разработка фронтенда

Установите Node.js 24 и запустите сервер на порту 8081. В этой папке выполните `npm ci --include=dev --include=optional` и `npm run dev`. Vite пересылает запросы `/api` на http://127.0.0.1:8081. Если порт 5173 занят контейнером `frontend`, остановите его перед запуском Vite.

Для проверки кода используйте `npm run lint` и `npm run build`. Для браузерных тестов укажите через `TABONLINE_E2E_URL` адрес тестового Docker-стека с отдельной базой и выполните `npm run test:e2e`. Без этой переменной Playwright сам поднимает собранный фронтенд на 5174 и обращается к API на 8082.
