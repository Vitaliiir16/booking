# Architecture

> Design document. Paths and class names are planned and are updated to match the implementation as modules are completed.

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
| auth | Registration, sign-in, session cookie, role guard. |
| users | Profile, photo, preferred sports. |
| catalog | Centres, halls, trainers, sections, schedule slots. |
| bookings | Booking lifecycle, checkout facade. |
| payments | Payment gateway interface and simulated processor adapter. |
| memberships | Pass plans and customer passes. |
| loyalty | Pricing strategies and points ledger. |
| promotions | Promotions and offers. |
| notifications | Domain event publisher, subscribers, reminder job. |

Admin endpoints (`/api/admin/*`) live in the module that owns the entity and reuse its services.

## Design patterns
| Pattern | Purpose | Planned location |
|---|---|---|
| Strategy | Price and bonus rules for each loyalty card tier. | backend/src/loyalty/strategies/ |
| State | Allowed booking status changes and behaviour. | backend/src/bookings/domain/states/ |
| Observer | Independent handlers react to booking, bonus, section and promotion events. | backend/src/notifications/events/ |
| Adapter | Converts the simulated payment processor API to the application's payment interface. | backend/src/payments/adapters/ |
| Facade | One checkout operation that coordinates the other parts. | backend/src/bookings/checkout/checkout.facade.ts |

How they work together during checkout:
1. The controller calls `CheckoutFacade.checkout()`.
2. The facade locks the customer, slot and booking rows in one transaction and repeats the availability checks.
3. `PricingService` picks the `PricingStrategy` for the customer's tier and returns the price and bonus points. If the request carries `expectedPriceMinor` and the price is different, checkout stops with 409 before any pass visit or payment.
4. The booking is funded for free, with a pass, or through `PaymentGateway`, implemented by `DemoPaymentAdapter` over `DemoPaymentProcessor`.
5. `Booking.confirm()` delegates to its current `BookingState`; only the pending state allows confirmation.
6. The loyalty entry is saved, then `DomainEventPublisher` publishes `BookingConfirmed` and `BonusAwarded`; the notification subscriber stores in-app notifications in the same transaction.

## Authentication and authorization
- Sign-in creates a server-side session stored in PostgreSQL (`sessions` table, token hashed). The browser keeps only an `HttpOnly` cookie; sign-out deletes the session, so a copied cookie stops working.
- The user is reloaded on every request, so role changes apply immediately. Passwords are hashed with scrypt and checked in constant time.
- Cross-site state-changing requests are rejected (`SameSite=Lax` cookie plus origin check). Registration and sign-in are rate limited.
- Routes are closed by default: public ones are marked explicitly, administrator routes use an `AdminPolicy`. Customers only receive their own records.

## Consistency rules
- Checkout locks rows in a fixed order (user, slot, booking) to prevent overbooking, double use of a pass and overlapping bookings.
- PostgreSQL exclusion constraints prevent overlapping slots in one hall or for one trainer. Creating or re-activating a slot first takes advisory transaction locks on its hall and trainer (sorted order), so two overlapping inserts queue instead of deadlocking.
- Unique keys prevent duplicates: one active booking per customer and slot, one loyalty entry per booking, one notification per customer and event.
- Money is stored as integer kopiykas; times as `timestamptz` in UTC.

## Diagrams
- Use cases: [use-cases.puml](use-cases.puml), [SVG](images/use-cases.svg)
- Classes: [class-diagram.puml](class-diagram.puml), [SVG](images/class-diagram.svg)
- Architecture: [architecture.puml](architecture.puml), [SVG](images/architecture.svg)
