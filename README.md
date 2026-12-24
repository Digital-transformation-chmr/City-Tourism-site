# 🏛️ Туристичний портал Черкас (City Tourism Site)

Веб-додаток на базі **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** та **Prisma**, створений для розвитку й популяризації туризму в Черкасах. Платформа об'єднує публічну частину для гостей і мешканців міста (пам'ятки, архітектура, екскурсії, заклади, готелі, інтерактивна мапа, новини з Telegram) та захищену панель адміністрування (`app/admin/`).

## 🛠️ Технологічний стек

* **Фреймворк:** Next.js (App Router, React, TypeScript)
* **Стилізація та анімації:** Tailwind CSS, GSAP, Motion (`motion/react`), кастомні UI-компоненти (`components/`, `app/components/`)
* **База даних та ORM:** Prisma (`prisma/schema.prisma`, міграції в `prisma/migrations/`)
* **Автентифікація:** Better Auth (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, маршрути `app/api/auth/*`)
* **Інтеграції:** Telegram API (отримання новин, синхронізація та завантаження медіа)
* **Додаткові можливості:** інтерактивна мапа, редактор маршрутів транспорту й екскурсій, підтримка локалізацій (`public/locales/en.json`, `public/locales/ua.json`), налаштування доступності (`app/accessability.tsx`)

---

## 📂 Структура проєкту

```text
City-Tourism-site-main/
├── app/
│   ├── admin/                  # Адміністративна панель управління контентом і системою
│   ├── api/                    # Backend Route Handlers (REST / сервісні ендпоінти)
│   ├── components/             # Бізнес-компоненти сайту (News, Places, UI, pageTransition)
│   ├── invite/[id]/            # Публічна сторінка переходу/реєстрації за запрошенням адміністратора
│   ├── lib/                    # Спільні хелпери, авторизація, Prisma та інтеграції з Telegram
│   ├── login/                  # Вхід до системи для адміністраторів
│   ├── reset-password/[token]/ # Сторінка скидання/відновлення пароля за токеном
│   ├── site/                   # Публічні сторінки туристичного порталу
│   ├── accessability.tsx       # Модуль/налаштування доступності сайту
│   ├── globals.css             # Глобальні стилі
│   ├── layout.tsx              # Кореневий layout додатку
│   └── not-found.tsx           # Кастомна сторінка 404
├── components/                 # Багаторазові візуальні/інтерактивні компоненти та стилі
├── generated/prisma/           # Згенерований клієнт Prisma
├── lib/                        # Загальні утиліти (`utils.ts`)
├── prisma/
│   ├── migrations/             # SQL-міграції бази даних
│   └── schema.prisma           # Опис моделей і зв'язків БД
├── public/                     # Статика (банери, літери, логотипи, фото місць, локалізації)
├── scripts/                    # Скрипти адміністрування та автоматизації
│   ├── create-admin.ts         # Створення адміністратора
│   ├── generate-session.py     # Генерація сесії Telegram (Python)
│   ├── generate-session.ts     # Генерація сесії Telegram (TypeScript)
│   └── sync-loop.ts            # Циклічна синхронізація новин
├── next.config.ts              # Конфігурація Next.js
├── prisma.config.ts            # Конфігурація Prisma
├── proxy.ts                    # Проксі/проміжна логіка запитів
└── tsconfig.json               # Налаштування TypeScript
```

---

## 🔐 Управління адміністративною частиною (`app/admin/`)

Доступ до адміністративної панелі керується через механізми автентифікації та перевірки прав (`app/lib/auth.ts`, `app/lib/admin-auth.ts`, маршрути в `app/api/auth/` та `app/api/admin/`), а спільний каркас сторінок формує `app/admin/layout.tsx`.

### Внутрішня структура `app/admin/`

```text
app/admin/
├── accept-invite/
│   └── page.tsx                   # Прийняття запрошення адміністратора та активація доступу
├── architect/
│   └── page.tsx                   # Управління підбіркою архітектурних об'єктів
├── change-password/
│   └── page.tsx                   # Зміна пароля поточного адміністратора
├── components/
│   ├── AdminBar.tsx               # Навігаційна/службова панель адміністратора
│   ├── LogoutButton.tsx           # Кнопка виходу із сесії
│   └── PlaceCollectionManager.tsx # Управління тематичними колекціями місць («Куди піти», «Архітектура»)
├── edit/
│   ├── [id]/
│   │   └── page.tsx               # Редагування конкретного місця/запису за ID
│   └── page.tsx                   # Загальний екран редагування туристичних об'єктів і контенту
├── excursions/
│   ├── [id]/
│   │   └── page.tsx               # Детальне редагування окремої екскурсії та її маршруту за ID
│   └── page.tsx                   # Створення, редагування та керування списком екскурсій
├── feedback/
│   └── page.tsx                   # Перегляд, обробка та модерація звернень/відгуків користувачів
├── select/
│   ├── mode-switch.tsx            # Перемикач режимів роботи відбору
│   ├── page.tsx                   # Сторінка табличного відбору записів
│   └── select-table-client.tsx    # Клієнтський компонент таблиці відбору
├── tableexc/
│   ├── excursion-table-client.tsx # Клієнтський компонент таблиці екскурсій
│   └── page.tsx                   # Табличне подання та керування екскурсіями
├── transport/
│   ├── RouteMapEditor.tsx         # Інтерактивний редактор маршрутів транспорту на мапі
│   └── page.tsx                   # Керування транспортними маршрутами
├── users/
│   └── page.tsx                   # Управління адміністраторами, запрошеннями та скиданням паролів
├── where-to-go/
│   └── page.tsx                   # Формування добірки рекомендованих місць «Куди піти»
├── layout.tsx                     # Спільний layout розділу адміністрування
└── page.tsx                       # Головний дашборд адміністративної панелі
```

### За що відповідає кожна сторінка та компонент у `app/admin/`

| Шлях / файл у `app/admin/` | Призначення та функціонал |
| :--- | :--- |
| **`/admin` (`page.tsx`)** | Головний дашборд адміністративної панелі — огляд розділів керування, швидкі переходи та ключові дії з наповнення сайту. |
| **`/admin/edit` (`page.tsx`)** | Основний екран редагування туристичних об'єктів/місць та супутнього контенту. |
| **`/admin/edit/[id]` (`page.tsx`)** | Редагування конкретного запису/місця за його ідентифікатором (`id`). |
| **`/admin/where-to-go` (`page.tsx`)** | Формування та керування добіркою рекомендованих локацій «Куди піти» (працює у зв'язці з `PlaceCollectionManager` та `/api/where-to-go`). |
| **`/admin/architect` (`page.tsx`)** | Управління добіркою архітектурних об'єктів / пам'яток архітектури (пов'язано з `/api/architect`). |
| **`/admin/excursions` (`page.tsx`)** | Створення, редагування та керування екскурсійними маршрутами й описом екскурсій. |
| **`/admin/excursions/[id]` (`page.tsx`)** | Детальне редагування окремої екскурсії та її параметрів/маршруту за `id`. |
| **`/admin/tableexc` (`page.tsx` + `excursion-table-client.tsx`)** | Табличне подання та зручне керування списком екскурсій. |
| **`/admin/select` (`page.tsx` + `select-table-client.tsx` + `mode-switch.tsx`)** | Вибір/відбір записів у табличному режимі та перемикання режимів роботи (`mode-switch.tsx`). |
| **`/admin/transport` (`page.tsx` + `RouteMapEditor.tsx`)** | Керування транспортними маршрутами та візуальне редагування шляхів на мапі через `RouteMapEditor.tsx` (`/api/transport-routes`). |
| **`/admin/feedback` (`page.tsx`)** | Перегляд, опрацювання та модерація зворотного зв'язку/повідомлень від користувачів сайту (`/api/feedback`). |
| **`/admin/users` (`page.tsx`)** | Керування обліковими записами адміністраторів, надсилання/контроль запрошень та скидання паролів (`/api/admin/users`, `/api/admin/invite`). |
| **`/admin/accept-invite` (`page.tsx`)** | Сторінка прийняття запрошення адміністратора та активації доступу. |
| **`/admin/change-password` (`page.tsx`)** | Зміна пароля поточного авторизованого адміністратора (`/api/auth/change-password`). |
| **`components/AdminBar.tsx`** | Спільна панель навігації/дій адміністратора. |
| **`components/LogoutButton.tsx`** | Кнопка завершення поточної сесії. |
| **`components/PlaceCollectionManager.tsx`** | Багаторазовий компонент керування тематичними добірками місць. |

---

## 🌐 Публічна частина сайту (`app/site/`) та API (`app/api/`)

### Внутрішня структура `app/site/`

```text
app/site/
├── AboutUs/
│   ├── AboutClient.tsx             # Клієнтська логіка та візуальна частина сторінки «Про нас»
│   ├── FeedbackModal.tsx           # Модальне вікно форми зворотного зв'язку / пропозицій
│   └── page.tsx                    # Серверна сторінка розділу «Про нас»
├── Attractions/
│   ├── AttractionsClient.tsx       # Інтерактивний список/фільтрація пам'яток і локацій
│   ├── Camerahero.tsx              # Герой-блок / візуальна презентація пам'яток
│   └── page.tsx                    # Сторінка пам'яток та цікавих місць
├── Excursions/
│   ├── [slug]/
│   │   ├── ExcursionDetailClient.tsx # Клієнтський інтерфейс детальної сторінки екскурсії
│   │   └── page.tsx                # Динамічна сторінка окремої екскурсії за slug
│   ├── ExcursionsClient.tsx        # Каталог/список екскурсій та маршрутів
│   └── page.tsx                    # Головна сторінка розділу екскурсій
├── Hotels/
│   ├── HotelsClient.tsx            # Клієнтський компонент каталогу готелів
│   └── page.tsx                    # Сторінка готелів і розміщення
├── InteractiveMap/
│   ├── MapClient.tsx               # Інтерактивна мапа міста з об'єктами та маршрутами
│   └── page.tsx                    # Сторінка інтерактивної мапи
├── PlacePage/
│   └── [id]/
│       ├── PlaceDetailClient.tsx   # Клієнтська частина детальної картки місця
│       └── page.tsx                # Динамічна сторінка конкретного місця за ID
├── WhereToEat/
│   ├── WhereToEatClient.tsx        # Інтерактивний каталог закладів харчування
│   └── page.tsx                    # Сторінка «Де поїсти»
├── HomeClient.tsx                  # Клієнтська логіка та анімації головної сторінки
├── heroMain.tsx                    # Головний hero-блок стартової сторінки
├── layout.tsx                      # Спільний layout публічної частини сайту
├── page.tsx                        # Головна сторінка порталу (`/site`)
└── provider.tsx                    # Провайдери контексту для публічної частини
```

### Backend API (`app/api/`)

* **Місця та добірки:** `/api/places`, `/api/places/[id]`, `/api/where-to-go`, `/api/where-to-go/[id]`, `/api/architect`, `/api/architect/[id]`.
* **Екскурсії та транспорт:** `/api/excursions`, `/api/excursions/[id]`, `/api/transport-routes`, `/api/transport-routes/[id]`.
* **Новини та Telegram:** `/api/news`, `/api/news/[id]`, `/api/news/sync`.
* **Зворотний зв'язок та медіа:** `/api/feedback`, `/api/feedback/[id]`, `/api/upload`.
* **Авторизація та адміністрування:** `/api/auth/*` (`login`, `logout`, `session`, `accept-invite`, `change-password`, `reset-password`, `[...all]`) та `/api/admin/*` (`users`, `users/reset-password`, `invite`, `invite/[id]`).

---

## 🚀 Повний гайд: від копіювання до деплою

### Крок 1. Клонування репозиторію та встановлення залежностей

```bash
git clone https://github.com/Digital-transformation-chmr/City-Tourism-site.git
cd City-Tourism-site-main
npm install
```

### Крок 2. Налаштування змінних середовища (`.env`)

Створіть файл `.env` (або `.env.local`) у корені проєкту та заповніть усі необхідні параметри:

```env
# 1. База даних (PostgreSQL / MySQL / SQLite — відповідно до вашого prisma/schema.prisma)
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"

# 2. Автентифікація (Better Auth)
BETTER_AUTH_SECRET="згенерований_випадковий_секретний_рядок_32+_символи"
BETTER_AUTH_URL="http://localhost:3000"

# 3. Інтеграція з Telegram
TG_API_ID=12345678
TG_API_HASH=your_api_hash_here
TG_SESSION=your_generated_session_string_here
TG_CHANNEL=@cherkasy_tourism_channel
NEXT_PUBLIC_TG_CHANNEL=cherkasy_tourism_channel
```

> **Увага:** ніколи не додавайте файл `.env` / `.env.local` до Git — секретні ключі мають зберігатися лише локально або в налаштуваннях вашого хостингу.

---

### Крок 3. Генерація `BETTER_AUTH_SECRET` та налаштування `BETTER_AUTH_URL`

* **`BETTER_AUTH_SECRET`** — криптографічний ключ для підпису токенів, сесій і cookie. Згенеруйте випадковий рядок (мінімум 32 символи):
  * **Linux / macOS / Git Bash:**
    ```bash
    openssl rand -base64 32
    ```
  * **Node.js (будь-яка ОС):**
    ```bash
    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    ```
  * **PowerShell (Windows):**
    ```powershell
    [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]])
    ```
* **`BETTER_AUTH_URL`** — базова адреса вашого сайту (без слеша `/` у кінці):
  * Локально: `http://localhost:3000`
  * На продакшені: `https://your-domain.com`

---

### Крок 4. Отримання ключів для підключення Telegram-каналу

1. **`TG_API_ID` та `TG_API_HASH`** (ключі застосунку Telegram API):
   * Перейдіть на [my.telegram.org](https://my.telegram.org) та увійдіть за номером телефону Telegram.
   * Відкрийте розділ **API development tools**.
   * Створіть застосунок (вкажіть **App title** та **Short name** латиницею, наприклад `cherkasy_tourism_sync`).
   * Скопіюйте числове значення в **`TG_API_ID`** та рядок-ключ у **`TG_API_HASH`**.
2. **`TG_SESSION`** (рядок авторизованої сесії):
   * Пропишіть `TG_API_ID` та `TG_API_HASH` у `.env`.
   * Запустіть один із готових скриптів генерації сесії:
     * TypeScript: `npx tsx scripts/generate-session.ts`
     * Python: `python scripts/generate-session.py`
   * Введіть у консолі номер телефону Telegram, код підтвердження (та пароль 2FA, якщо увімкнений).
   * Скопіюйте згенерований рядок сесії в **`TG_SESSION`**.
3. **`TG_CHANNEL`** (канал для серверної частини та синхронізації):
   * Для **публічного каналу**: `@username_каналу` або `username` (залежно від очікуваного формату в `app/lib/`).
   * Для **приватного каналу**: числовий ID виду `-1001234567890` (можна дізнатися, переславши повідомлення з каналу боту `@userinfobot` або `@JsonDumpBot`).
4. **`NEXT_PUBLIC_TG_CHANNEL`** (публічна назва каналу для фронтенду):
   * Вказується публічний `username` каналу (перевірте в коді, чи підставляється перед ним `https://t.me/`, щоб не дублювати URL або символ `@`).

---

### Крок 5. Налаштування бази даних (Prisma) та створення адміністратора

1. Застосуйте міграції та згенеруйте клієнт Prisma:
   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```
   > Для роботи з БД у коді використовуйте єдиний клієнт: `import prisma from "@/app/lib/prisma";`

2. Створіть першого адміністратора через готовий скрипт:
   ```bash
   npx tsx scripts/create-admin.ts
   ```

---

### Крок 6. Локальний запуск та синхронізація новин

1. Запустіть dev-сервер:
   ```bash
   npm run dev
   ```
2. Відкрийте у браузері:
   * Публічний сайт: `http://localhost:3000/site` (або `http://localhost:3000`)
   * Вхід в адмінку: `http://localhost:3000/login`
   * Панель адміністрування: `http://localhost:3000/admin`
3. Для періодичного оновлення новин з Telegram використовуйте скрипт `scripts/sync-loop.ts` або ендпоінт `/api/news/sync`.

---

### Крок 7. Збірка та деплой на продакшн

#### Варіант A: Деплой на Vercel (рекомендовано для Next.js)

1. Запуште код на GitHub / GitLab / Bitbucket.
2. Імпортуйте репозиторій у [Vercel](https://vercel.com).
3. У розділі **Settings → Environment Variables** додайте всі змінні з `.env`:
   * `DATABASE_URL` (продакшн база даних)
   * `BETTER_AUTH_SECRET` (новий надійний ключ для продакшену)
   * `BETTER_AUTH_URL` (`https://your-domain.vercel.app` або ваш власний домен)
   * `TG_API_ID`, `TG_API_HASH`, `TG_SESSION`, `TG_CHANNEL`, `NEXT_PUBLIC_TG_CHANNEL`
4. У налаштуваннях **Build Command** (за потреби) вкажіть:
   ```bash
   npx prisma generate && npm run build
   ```
5. Перед першим запуском застосуйте міграції до продакшн БД:
   ```bash
   npx prisma migrate deploy
   ```
6. Натисніть **Deploy**.

#### Варіант B: Деплой на власний VPS / сервер (Node.js + PM2)

1. На сервері склонуйте репозиторій, встановіть залежності та створіть `.env` із продакшн-значеннями (`BETTER_AUTH_URL="https://your-domain.com"`).
2. Згенеруйте клієнт Prisma, застосуйте міграції та зберіть проєкт:
   ```bash
   npm ci
   npx prisma generate
   npx prisma migrate deploy
   npm run build
   ```
3. Запустіть сайт (наприклад, через PM2):
   ```bash
   pm2 start npm --name "cherkasy-tourism" -- start
   pm2 save
   ```
4. *(За бажанням)* Запустіть окремим процесом фонову синхронізацію новин:
   ```bash
   pm2 start "npx tsx scripts/sync-loop.ts" --name "cherkasy-news-sync"
   ```
5. Налаштуйте **Nginx / Caddy** як reverse proxy на порт `3000` із HTTPS-сертифікатом (Let's Encrypt).

---

## ✅ Чеклист перед запуском у продакшн

* [ ] Всі секрети (`BETTER_AUTH_SECRET`, `TG_API_HASH`, `TG_SESSION`, `DATABASE_URL`) задані в оточенні сервера і відсутні в Git.
* [ ] `BETTER_AUTH_URL` вказує на реальний `https://` домен сайту.
* [ ] Виконано `npx prisma migrate deploy` на продакшн базі даних.
* [ ] Створено адміністратора (`npx tsx scripts/create-admin.ts`) і перевірено вхід у `/admin`.
* [ ] Перевірено завантаження новин (`/api/news/sync`) та роботу основних сторінок сайту.