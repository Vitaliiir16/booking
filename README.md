# Booking

## Assignment

Мета роботи – практичне засвоєння методів проектування та розробки  
програмного забезпечення із використанням технології об’єктно-орієнтованого  
програмування та шаблонів проектування.  
1. Технічне завдання на проект. Загальні вимоги  
Потрібно спроектувати і реалізувати інформаційну систему для заданої  
предметної області згідно зазначених вимог.  
1. Виконайте попередній аналіз заданої предметної області та розробіть  
Use Cases діаграму системи.  
2. Спроектувати архітектуру та дизайн веб-додатку з використанням  
засобів візуального моделювання та документування – ідентифікувати основні  
сутності і розробити UML-діаграму класів системи в цілому.  
3. Для всіх варіантів завдань необхідно застосовувати GoF-шаблони  
проектування програмного забезпечення. Тому спочатку потрібно провести  
аналіз предметної області і вимог та визначити необхідні шаблони, які  
реалізовуватимуть відповідний функціонал. Важливо ретельно продумати, як  
різні шаблони будуть працювати разом в одному проекті.  
4. При розробленні проекту вітається і буде відповідно оцінюватися  
застосування сучасних архітектурних стилів, GRASP-патернів, SOLIDпринципів тощо.  
5. Необхідні для функціонування проектованих систем дані зберігати в БД.  
6. При побудові додатку застосувати REST підхід, додаток повинен мати  
реалізований користувацький веб-інтерфейс для коректної роботи в відповідній  
предметній області.  
7. Подумайте над створенням не лише клієнтської, але й адмін-частини  
проектованого додатку на якій буде реалізована можливість додавати основні  
сутності вашої предметної області, здійснювати необхідні налаштування тощо.  
8. Проект заливається на Гітхаб, має простежуватися власна історія  
комітів.  
9. Обмежень щодо застосовуваних для реалізації проекту технологій  
немає, тому очікується, що різні студенти обиратимуть свої власні шляхи  
реалізації проєкту, що буде додатково свідчити про їх індивідуальну роботу.  

Проєкт 1 – Онлайн-сервіс бронювання спортивних залів та секцій  
Опис:  
Необхідно спроєктувати та реалізувати інформаційну систему (веб-додаток),  
що імітує роботу мережі спортивних центрів. Користувачі зможуть переглядати  
доступні спортивні зали, секції та тренерів, здійснювати онлайн-бронювання,  
оплачувати послуги, а також отримувати персональні пропозиції та сповіщення.  
Основні функції системи:  
1. Каталог послуг і секцій  
o Перегляд доступних залів, секцій (футбол, йога, фітнес, плавання  
тощо).  
o Фільтри за видом спорту, рівнем підготовки, віковою категорією.  
2. Бронювання  
o Резервування залу або місця в секції на певну дату і час.  
o Підтвердження замовлення  
3. Персональний кабінет користувача  
o Перегляд історії бронювань.  
o Редагування профілю (контактні дані, фото, переваги).  
o Управління абонементами (разові, місячні, корпоративні).  
4. Система лояльності  
o Картки клієнтів: стандартна, преміум, корпоративна (наприклад,  
преміум включає безкоштовний доступ до басейну).  
o Нарахування бонусних балів за кожне бронювання.  
5. Сповіщення та повідомлення  
o Нагадування про майбутнє тренування.  
o Інформація про нові секції або акції.  
o Повідомлення про нарахування бонусів.  

## About

Booking is a web application for a network of sports centres. Visitors browse halls, sections and trainers and filter them by sport, level and age category. Customers book a whole hall or a place in a section, confirm the booking with a simulated payment or a pass, manage their profile and passes, collect loyalty points and receive in-app notifications. Administrators manage centres, halls, trainers, sections, the schedule, pass plans, promotions and customer loyalty cards.

Status: complete for the coursework scope. Implemented: the Docker Compose stack, database migrations, API health checks, Swagger, registration, sign-in and sign-out with server-side sessions, role-based access (customer and administrator), the profile page with photo and preferred sports, and the public catalogue of centres, halls, trainers, sections and upcoming slots with filters, together with the administrator screens that manage them, and booking: a customer creates a pending booking for a slot, sees the booking history, cancels a pending booking, and pending bookings of started slots are cancelled automatically. A pending booking does not hold a place; checkout confirms it for free, with a pass or with a simulated payment. Customers buy, view, use and cancel single-visit, monthly and corporate passes, and administrators manage the pass plans. Loyalty cards (Standard, Premium, Corporate) set the price and the bonus points of every confirmed booking; customers see their card, balance and history, and administrators assign the cards. Checkout confirms the price the customer saw: if it changed meanwhile, the booking stays pending until the new price is confirmed. Customers receive in-app notifications (booking confirmed, bonus points added, a reminder 24 hours before a booking, new sections and promotions for their preferred sports) and see matching promotions and new sections on the Offers page; administrators create, edit, activate, deactivate and announce promotions and announce new sections. Announcing is a one-time notice, not a visibility switch: a section appears in the catalogue while it is active, whether or not it was announced. Promotions are information only and never change a price. Administrators also search and filter the user list in pages, and review the bookings of all customers (by status, customer and training date) with their payment attempts, pass and bonus points; this overview is read-only, and a confirmed booking cannot be cancelled by anyone. A catalogue item (hall, section, slot) cannot be switched on again while its centre, hall, section or trainer is inactive. Beyond the assignment, accounts have a recovery key (shown once at registration, stored only as a hash) that resets a forgotten password; signed-in users can change their password and generate a new key in the profile. The key is a second secret, not two-factor authentication: anyone who knows an e-mail and its key can take the account over.

## Technologies

- Backend: NestJS, TypeScript, TypeORM
- Frontend: React, TypeScript, Vite
- Database: PostgreSQL
- Environment: Docker Compose

## Run locally

Requirements: Docker with Docker Compose.

```
docker compose up --build
```

- Web application: http://localhost:3000
- API documentation (Swagger): http://localhost:3000/api/docs
- Health checks: `/api/health` and `/api/ready`

Database migrations are applied automatically when the backend starts, and PostgreSQL data is kept in the `pgdata` Docker volume. Optional settings can be overridden by copying `.env.example` to `.env`; the defaults work without it. If port 3000 is already in use on your machine, set `WEB_PORT` (for example `WEB_PORT=3100`) in `.env` or in the shell, and open the application and API documentation on that port instead.

The seed also adds a demo catalogue (three centres, halls, trainers, sections and schedule slots for the next 14 days). It runs on every start and does not create duplicates.

Demo accounts (created by the seed on every start). They have publicly known passwords and are **not intended for production**: use them only on a local machine, and remove or change them before exposing the application anywhere else. For that reason the web port is published on `127.0.0.1` only, so the application is reachable from this computer but not from the network. Set `WEB_BIND_ADDRESS` in `.env` to change this deliberately.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | admin@booking.local | Admin12345 |
| Customer | customer@booking.local | Customer12345 |

Open the application through `http://localhost` (not a LAN address): the session cookie is marked `Secure`, which browsers accept only for `localhost` over plain HTTP. Sign-in and registration are limited to 20 attempts per minute per IP address; change the limit with `AUTH_RATE_LIMIT` in `.env`. `RECOVERY_RATE_LIMIT` (default 5 per 15 minutes) sets the budgets of the password and recovery key actions: password reset attempts are counted per e-mail address and per IP address (twice that), and the checks of the current password (changing the password and generating a recovery key share one budget) are counted per user. These counters are in memory, so a restart of the backend clears them.

Payments in this project are simulated. No real payment provider is used and no card data is collected. Limits of the simulation:

- The customer chooses the result of a payment (Approve or Decline); nothing is charged and no money moves.
- The in-process processor is called while the checkout transaction holds its database locks. That is acceptable for an instant simulator; a real provider would need a different flow (reserve first, confirm after the provider answers).
- Every declined attempt is stored as a payment row and attempts are not rate limited.
- A pass purchase has no idempotency key: repeating it while the pass is active answers 409, and a pass cancelled by the customer is not refunded.
- There is no refund and no payment history screen.

## Design patterns

All five patterns are implemented:

| Pattern | Purpose | Location |
| --- | --- | --- |
| Strategy | Select price and bonus rules for each loyalty card tier; used by checkout and the price quote. | `backend/src/loyalty/strategies/` |
| State | Control allowed booking status changes and behaviour. | `backend/src/bookings/domain/states/` |
| Observer | Notify independent subscribers about booking, bonus, reminder, section and promotion events; they store in-app notifications in the publisher's transaction. | `backend/src/events/`, `backend/src/notifications/subscribers/` |
| Adapter | Convert the simulated payment processor API to the application's payment interface. | `backend/src/payments/adapters/` |
| Facade | Coordinate a single checkout operation through the domain services. | `backend/src/bookings/checkout/checkout.facade.ts` |

## Known limitations

The application was checked by an independent test pass (226 scenarios; no critical or major defects). A few minor defects are accepted for this coursework and are not fixed:

- Double-clicking Book, Pay or Announce can show a false error message or leave an extra declined payment row; data stays consistent.
- After signing out and in as another user, the browser may open the previous page of the previous account (no foreign data is shown).
- A confirmed booking cannot be cancelled by anyone, including administrators.
- The pending-booking list shows the slot price, not the price for the customer's card; the card price appears at checkout.
- Very unusual input (NUL characters, extremely deep JSON) is answered with 500 instead of 400; nothing is stored.
- Rate limits are kept in memory and reset when the backend restarts.
- Only Chrome was tested; there is no automated test suite in the repository.

## Architecture

- [Domain analysis](docs/domain-analysis.md)
- [Architecture](docs/architecture.md)
- [Use case diagram](docs/images/use-cases.svg) ([source](docs/use-cases.puml))
- [Class diagram](docs/images/class-diagram.svg) ([source](docs/class-diagram.puml))
- [Architecture diagram](docs/images/architecture.svg) ([source](docs/architecture.puml))
