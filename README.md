# 🏛️ Туристичний портал Черкас (City Tourism Site)

Веб-додаток на базі **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** та **Prisma**, створений для розвитку й популяризації туризму в Черкасах. Платформа об'єднує публічну частину для гостей і мешканців міста (пам'ятки, архітектура, екскурсії, заклади, готелі, інтерактивна мапа, новини з Telegram) та захищену панель адміністрування (`app/admin/`).

## 🛠️ Технологічний стек

* **Фреймворк:** Next.js (App Router, React, TypeScript)
* **Стилізація та анімації:** Tailwind CSS, GSAP, Motion (`motion/react`), кастомні UI-компоненти (`components/`, `app/components/`)
* **База даних та ORM:** Prisma (`prisma/schema.prisma`, міграції в `prisma/migrations/`)
* **Інтеграції:** Telegram API (отримання новин, синхронізація та завантаження медіа)
* **Додаткові можливості:** інтерактивна мапа, редактор маршрутів транспорту й екскурсій, підтримка локалізацій (`public/locales/en.json`, `public/locales/ua.json`), налаштування доступності (`app/accessability.tsx`)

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

## 🔐 Управління адміністративною частиною (`app/admin/`)

Доступ до адміністративної панелі керується через механізми автентифікації та перевірки прав (`app/lib/auth.ts`, `app/lib/admin-auth.ts`, маршрути в `app/api/auth/` та `app/api/admin/`), а спільний каркас сторінок формує `app/admin/layout.tsx`.

### Внутрішня структура `app/admin/`

```text
app/admin/
├── accept-invite/
│   └── page.tsx                  # Прийняття запрошення адміністратора та активація доступу
├── architect/
│   └── page.tsx                  # Управління підбіркою архітектурних об'єктів
├── change-password/
│   └── page.tsx                  # Зміна пароля поточного адміністратора
├── components/
│   ├── AdminBar.tsx              # Навігаційна/службова панель адміністратора
│   ├── LogoutButton.tsx          # Кнопка виходу із сесії
│   └── PlaceCollectionManager.tsx# Управління тематичними колекціями місць («Куди піти», «Архітектура»)
├── edit/
│   ├── [id]/
│   │   └── page.tsx              # Редагування конкретного місця/запису за ID
│   └── page.tsx                  # Загальний екран редагування туристичних об'єктів і контенту
├── excursions/
│   ├── [id]/
│   │   └── page.tsx              # Детальне редагування окремої екскурсії та її маршруту за ID
│   └── page.tsx                  # Створення, редагування та керування списком екскурсій
├── feedback/
│   └── page.tsx                  # Перегляд, обробка та модерація звернень/відгуків користувачів
├── select/
│   ├── mode-switch.tsx           # Перемикач режимів роботи відбору
│   ├── page.tsx                  # Сторінка табличного відбору записів
│   └── select-table-client.tsx   # Клієнтський компонент таблиці відбору
├── tableexc/
│   ├── excursion-table-client.tsx# Клієнтський компонент таблиці екскурсій
│   └── page.tsx                  # Табличне подання та керування екскурсіями
├── transport/
│   ├── RouteMapEditor.tsx        # Інтерактивний редактор маршрутів транспорту на мапі
│   └── page.tsx                  # Керування транспортними маршрутами
├── users/
│   └── page.tsx                  # Управління адміністраторами, запрошеннями та скиданням паролів
├── where-to-go/
│   └── page.tsx                  # Формування добірки рекомендованих місць «Куди піти»
├── layout.tsx                    # Спільний layout розділу адміністрування
└── page.tsx                      # Головний дашборд адміністративної панелі
```

### За що відповідає кожна сторінка та компонент у `app/admin/`

| Шлях / файл у `app/admin/` | Призначення та функціонал |
| --- | --- |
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

## 🌐 Публічна частина сайту (`app/site/`) та API (`app/api/`)

### Внутрішня структура `app/site/`

```text
app/site/
├── AboutUs/
│   ├── AboutClient.tsx           # Клієнтська логіка та візуальна частина сторінки «Про нас»
│   ├── FeedbackModal.tsx         # Модальне вікно форми зворотного зв'язку / пропозицій
│   └── page.tsx                  # Серверна сторінка розділу «Про нас»
├── Attractions/
│   ├── AttractionsClient.tsx     # Інтерактивний список/фільтрація пам'яток і локацій
│   ├── Camerahero.tsx            # Герой-блок / візуальна презентація пам'яток
│   └── page.tsx                  # Сторінка пам'яток та цікавих місць
├── Excursions/
│   ├── [slug]/
│   │   ├── ExcursionDetailClient.tsx # Клієнтський інтерфейс детальної сторінки екскурсії
│   │   └── page.tsx              # Динамічна сторінка окремої екскурсії за slug
│   ├── ExcursionsClient.tsx      # Каталог/список екскурсій та маршрутів
│   └── page.tsx                  # Головна сторінка розділу екскурсій
├── Hotels/
│   ├── HotelsClient.tsx          # Клієнтський компонент каталогу готелів
│   └── page.tsx                  # Сторінка готелів і розміщення
├── InteractiveMap/
│   ├── MapClient.tsx             # Інтерактивна мапа міста з об'єктами та маршрутами
│   └── page.tsx                  # Сторінка інтерактивної мапи
├── PlacePage/
│   └── [id]/
│       ├── PlaceDetailClient.tsx # Клієнтська частина детальної картки місця
│       └── page.tsx              # Динамічна сторінка конкретного місця за ID
├── WhereToEat/
│   ├── WhereToEatClient.tsx      # Інтерактивний каталог закладів харчування
│   └── page.tsx                  # Сторінка «Де поїсти»
├── HomeClient.tsx                # Клієнтська логіка та анімації головної сторінки
├── heroMain.tsx                  # Головний hero-блок стартової сторінки
├── layout.tsx                    # Спільний layout публічної частини сайту
├── page.tsx                      # Головна сторінка порталу (`/site`)
└── provider.tsx                  # Провайдери контексту для публічної частини
```

### За що відповідають розділи та файли в `app/site/`

* **Головна сторінка (`page.tsx`, `HomeClient.tsx`, `heroMain.tsx`, `layout.tsx`, `provider.tsx`):** формує стартову сторінку порталу з hero-секцією, підбірками місць («Куди піти в перший день»), архітектурою, категоріями екскурсій, новинами та блоком зворотного зв'язку.
* **«Про нас» (`AboutUs/page.tsx`, `AboutUs/AboutClient.tsx`, `AboutUs/FeedbackModal.tsx`):** містить інформацію про проєкт та форму зворотного зв'язку (`FeedbackModal.tsx`), через яку користувачі можуть надіслати ідею, зауваження або пропозицію нового місця.
* **Пам'ятки та локації (`Attractions/page.tsx`, `Attractions/AttractionsClient.tsx`, `Attractions/Camerahero.tsx`):** представляє туристичні об'єкти й пам'ятки міста з візуальним акцентом і інтерактивною подачею.
* **Екскурсії (`Excursions/page.tsx`, `Excursions/ExcursionsClient.tsx`, `Excursions/[slug]/page.tsx`, `Excursions/[slug]/ExcursionDetailClient.tsx`):** каталог екскурсійних маршрутів та детальна сторінка обраної екскурсії за `slug` з описом, точками/маршрутом і деталями.
* **Готелі (`Hotels/page.tsx`, `Hotels/HotelsClient.tsx`):** добірка варіантів проживання та готелів у Черкасах.
* **Інтерактивна мапа (`InteractiveMap/page.tsx`, `InteractiveMap/MapClient.tsx`):** мапа міста для перегляду локацій, маршрутів і орієнтування на місцевості.
* **Картка місця (`PlacePage/[id]/page.tsx`, `PlacePage/[id]/PlaceDetailClient.tsx`):** детальна сторінка конкретного туристичного об'єкта/закладу/пам'ятки за його `id`.
* **Заклади харчування (`WhereToEat/page.tsx`, `WhereToEat/WhereToEatClient.tsx`):** каталог кафе, ресторанів і закладів харчування з фільтрацією/переглядом пропозицій.

### Backend API (`app/api/`)

* **Місця та добірки:** `/api/places`, `/api/places/[id]`, `/api/where-to-go`, `/api/where-to-go/[id]`, `/api/architect`, `/api/architect/[id]`.
* **Екскурсії та транспорт:** `/api/excursions`, `/api/excursions/[id]`, `/api/transport-routes`, `/api/transport-routes/[id]`.
* **Новини та Telegram:** `/api/news`, `/api/news/[id]`, `/api/news/sync`.
* **Зворотний зв'язок та медіа:** `/api/feedback`, `/api/feedback/[id]`, `/api/upload`.
* **Авторизація та адміністрування:** `/api/auth/*` (`login`, `logout`, `session`, `accept-invite`, `change-password`, `reset-password`, `[...all]`) та `/api/admin/*` (`users`, `users/reset-password`, `invite`, `invite/[id]`).

## 🚀 Локальний запуск і робота з базою даних

1. Встановіть залежності:

   ```bash
   npm install
   ```

2. Створіть `.env` у корені проєкту та заповніть змінні середовища (підключення до БД, ключі/сесія Telegram, секрети авторизації).

3. Застосуйте міграції та згенеруйте клієнт Prisma:

   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```

   > Для роботи з БД у коді використовуйте єдиний клієнт: `import prisma from "@/app/lib/prisma";`

4. За потреби створіть адміністратора та запустіть dev-сервер:

   ```bash
   npx tsx scripts/create-admin.ts
   npm run dev
   ```

## 🔄 Синхронізація новин з Telegram

Логіка отримання, синхронізації та завантаження медіа через Telegram зосереджена в `app/lib/`:

* `telegram.ts` — базова конфігурація/клієнт;
* `fetchTelegramNews.ts` та `syncNews.ts` — вибірка та синхронізація постів у БД;
* `uploadTG.ts` — завантаження медіафайлів.

Для первинної авторизації сесії використовуйте `scripts/generate-session.ts` або `scripts/generate-session.py`, а для періодичного оновлення новин — `scripts/sync-loop.ts` або ендпоінт `/api/news/sync`.