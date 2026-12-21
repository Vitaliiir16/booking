# Architecture

> Describes the implemented system. Paths and class names match the code.

## Overview
Booking is a modular monolith. A React single-page application talks to a NestJS REST API through an nginx reverse proxy on the same origin. The API stores data in PostgreSQL through TypeORM. All three parts run in Docker Compose.

![Architecture](images/architecture.svg)

## Layers
| Layer | Responsibility |
|---|---|
| Web UI (React, Vite) | Pages for guests, customers and administrators; calls `/api`. |
| Controllers | HTTP routing, DTO validation, authentication and role guards. |
| Services and facade | Use cases and transactions. |
| Domain | Booking states, pricing strategies, domain events, payment adapter. |
| Persistence | TypeORM entities, repositories and migrations in PostgreSQL. |

## Backend modules
| Module | Content |
|---|---|
| auth | Registration, sign-in, session cookie, role guard, password reset with a recovery key, password change. |
| users | Profile, photo, preferred sports. |
| catalog | Centres, halls, trainers, sections, schedule slots. |
| bookings | Booking lifecycle, checkout facade. |
| payments | Payment gateway interface and simulated processor adapter. |
| memberships | Pass plans and customer passes. |
| loyalty | Pricing strategies and points ledger. |
| promotions | Promotions and offers. |
| events | `DomainEventPublisher` and the domain event types shared by the modules that publish and subscribe. |
| notifications | Event subscribers, stored notifications, reminder job. |

Admin endpoints (`/api/admin/*`) live in the module that owns the entity and reuse its services. The one exception is the administrator's booking overview (`GET /api/admin/bookings`, `GET /api/admin/bookings/:id`): it is a read-only report over data of four modules, so `AdminBookingsService` in the bookings module reads the bookings (with their customer, slot, hall, centre, section and trainer), payments, loyalty entries and passes through their repositories instead of adding a read method to each owner's service. It has no write method, so a booking, a payment or a bonus entry can only change through the customer's own cancel and checkout. The pass state shown there (active, used up, expired, cancelled) comes from the same `passState` rule as the customer's Passes page.

## Design patterns
| Pattern | Purpose | Location |
|---|---|---|
| Strategy | Price and bonus rules for each loyalty card tier. | backend/src/loyalty/strategies/ |
| State | Allowed booking status changes and behaviour. | backend/src/bookings/domain/states/ |
| Observer | Independent subscribers react to booking, bonus, reminder, section and promotion events. | backend/src/events/, backend/src/notifications/subscribers/ |
| Adapter | Converts the simulated payment processor API to the application's payment interface. | backend/src/payments/adapters/ |
| Facade | One checkout operation that coordinates the other parts. | backend/src/bookings/checkout/checkout.facade.ts |

How they work together during checkout:
1. The controller calls `CheckoutFacade.checkout()`.
2. The facade locks the customer, slot and booking rows in one transaction and repeats the availability checks.
3. `PricingService` picks the `PricingStrategy` for the customer's tier and returns the price and bonus points. If the request carries `expectedPriceMinor` and the price is different, checkout stops with 409 before any pass visit or payment.
4. The booking is funded for free, with a pass, or through `PaymentGateway`, implemented by `DemoPaymentAdapter` over `DemoPaymentProcessor`.
5. `Booking.confirm()` looks up the `BookingState` object for the booking's status (`stateOf(status)`) and delegates to it; only the pending state allows confirmation.
6. The loyalty entry is saved, then `DomainEventPublisher` publishes `BookingConfirmed` and `BonusAwarded`; the notification subscriber stores in-app notifications in the same transaction.

Other publishers of the same events: the reminder job (every minute, `ReminderDue` for confirmed bookings that start within 24 hours) and the administrator's announce actions for a section or a promotion (`SectionPublished`, `PromotionPublished`). Publishing is synchronous and uses the caller's transaction, so a notification and its cause are saved or rolled back together. Each notification has an event key such as `reminder:<bookingId>`; a unique key per customer and event makes repeated checkouts, scheduler runs and restarts harmless. Promotions are information only: no pricing code reads them. "Publishing" a section or a promotion is a one-time announcement (`publishedAt`): it notifies the matching customers and lists the item under Offers, but it never changes what the public catalogue shows; a section is visible there while it and its parent chain are active, announced or not.

## Authentication and authorization
- Sign-in creates a server-side session stored in PostgreSQL (`sessions` table, token hashed). The browser keeps only an `HttpOnly` cookie; sign-out deletes the session, so a copied cookie stops working.
- The user is reloaded on every request, so role changes apply immediately. Passwords are hashed with scrypt and checked in constant time.
- Cross-site state-changing requests are rejected (`SameSite=Lax` cookie plus origin check). Registration and sign-in are rate limited.
- Routes are closed by default: public ones are marked explicitly, administrator routes use an `AdminPolicy`. Customers only receive their own records.

## Consistency rules
- Checkout locks rows in a fixed order (user, slot, booking, pass) to prevent overbooking, double use of a pass and overlapping bookings.
- Deactivating a slot, section, hall, trainer or centre is refused while an upcoming slot below it has a confirmed booking. Every request that switches a hall, section or slot on is checked, also for an item that already looks active: it is refused while something above it is inactive (the same rule that creation follows). The check runs inside the update transaction and does not trust what the request read earlier; the parent row is read `FOR SHARE` (a slot is read after its own row lock), so a deactivation running at the same moment either finishes first (409 here) or waits.
- PostgreSQL exclusion constraints prevent overlapping slots in one hall or for one trainer. Creating or re-activating a slot first takes advisory transaction locks on its hall and trainer (sorted order), so two overlapping inserts queue instead of deadlocking.
- Unique keys prevent duplicates: one active booking per customer and slot, one loyalty entry per booking, one notification per customer and event.
- Money is stored as integer kopiykas; times as `timestamptz` in UTC.

## Diagrams
- Use cases: [use-cases.puml](use-cases.puml), [SVG](images/use-cases.svg)
- Classes: [class-diagram.puml](class-diagram.puml), [SVG](images/class-diagram.svg)
- Architecture: [architecture.puml](architecture.puml), [SVG](images/architecture.svg)
