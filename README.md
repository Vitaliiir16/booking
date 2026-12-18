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

Status: under development. The design is complete; the application is being implemented module by module, and this README is updated as features are finished.

## Technologies

- Backend: NestJS, TypeScript, TypeORM
- Frontend: React, TypeScript, Vite
- Database: PostgreSQL
- Environment: Docker Compose

## Run locally

The application is not runnable yet. Docker Compose instructions will be added together with the first runnable version.

Payments in this project are simulated. No real payment provider is used and no card data is collected.

## Design patterns

Planned implementations (locations will be confirmed when the code is written):

| Pattern | Purpose | Location |
| --- | --- | --- |
| Strategy | Select price and bonus rules for each loyalty card tier. | `backend/src/loyalty/strategies/` (planned) |
| State | Control allowed booking status changes and behaviour. | `backend/src/bookings/domain/states/` (planned) |
| Observer | Notify independent handlers about booking, bonus, section and promotion events. | `backend/src/notifications/events/` (planned) |
| Adapter | Convert the simulated payment processor API to the application's payment interface. | `backend/src/payments/adapters/` (planned) |
| Facade | Coordinate a single checkout operation through the domain services. | `backend/src/bookings/checkout/checkout.facade.ts` (planned) |

## Architecture

- [Domain analysis](docs/domain-analysis.md)
- [Architecture](docs/architecture.md)
- [Use case diagram](docs/images/use-cases.svg) ([source](docs/use-cases.puml))
- [Class diagram](docs/images/class-diagram.svg) ([source](docs/class-diagram.puml))
- [Architecture diagram](docs/images/architecture.svg) ([source](docs/architecture.puml))
