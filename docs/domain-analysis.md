# Domain analysis

> Domain analysis of the implemented system.

## Purpose
Booking simulates an online service for a network of sports centres. Visitors browse halls, sections and trainers. Customers reserve a whole hall or a place in a section for a scheduled time, confirm the order with a simulated payment or a pass, collect loyalty points and receive in-app notifications. Administrators maintain the catalogue, schedule, passes, promotions and customer loyalty cards.

## Actors
| Actor | Description |
|---|---|
| Guest | Unauthenticated visitor. Browses the catalogue and schedule, registers, signs in. |
| Customer | Registered user. Books, pays, manages profile and passes, views loyalty points, offers and notifications. |
| Administrator | Staff account created by the system seed. Manages catalogue, schedule, plans, promotions and loyalty tiers. |
| Scheduler | Internal timer. Sends training reminders and expires unpaid orders. |

## Glossary
| Term | Meaning |
|---|---|
| Sports centre | A location of the network with an address. |
| Hall | A room in a centre intended for one sport (football field, pool, yoga studio, gym). |
| Section | A regular group training in a hall with a trainer, sport, level and age category. |
| Trainer | A coach who leads sections. |
| Schedule slot | A time interval in a hall. A hall slot is rented as a whole (one booking); a section slot has a number of places. |
| Booking | A customer's order for one slot. Statuses: Pending, Confirmed, Cancelled. |
| Checkout | Confirmation of a pending booking by paying, using a pass, or for free. |
| Pass | A purchased membership: single visit, monthly or corporate. |
| Loyalty card | Customer tier: Standard, Premium or Corporate. Affects price and bonus points. |
| Bonus points | Points added to the customer's balance for each confirmed booking. |
| Promotion | An announcement of a special offer, optionally for one sport. |
| Notification | An in-app message for one customer. |

## Business rules
1. The catalogue and schedule are public; booking, checkout, profile, passes, loyalty and notifications require sign-in.
2. Registration always creates a Customer with a Standard card. Administrator accounts come from the seed only.
3. A slot can be booked only if it is active, in the future and has a free place. A customer cannot hold two active bookings for one slot or two confirmed bookings that overlap in time.
4. A new booking is Pending and does not reserve a place. A place is taken only when checkout confirms it; the last place goes to the first successful checkout.
5. Checkout calculates the price on the server from the slot price and the loyalty card:
   - Standard: full price, +10 points.
   - Premium: places in swimming sections are free, other bookings full price, +15 points.
   - Corporate: 15% discount rounded to the kopiyka, +20 points.
6. Checkout funding: free (price 0), an active pass (section places only), or a simulated payment that the customer approves or declines. A declined payment keeps the booking Pending. A booking paid with a pass needs no money, one visit of the pass is used.
   The customer confirms the price shown in the quote; if the price has changed since (the slot price or the card), checkout answers 409 and takes nothing until the customer confirms the new price.
7. Points are added once per confirmed booking, including free and pass-funded ones. Points are collected, not spent.
8. Only Pending bookings can be cancelled. A Pending booking whose slot has started is cancelled automatically.
9. Passes: single visit (1 visit, 30 days), monthly (unlimited, 30 days), corporate (unlimited, 90 days, company name required). A customer can hold one active pass. A visit is used only when a booking is confirmed.
10. Payments are simulated. No card data is requested or stored. Amounts are stored in kopiykas (UAH).
11. Notifications are created inside the application for: confirmed booking, bonus points, reminder 24 hours before training, new section and promotion matching the customer's preferred sports.
12. Administrators deactivate entities instead of deleting them, so history stays intact. Slots in one hall, or for one trainer, cannot overlap.
13. Times are stored in UTC and shown in the Europe/Kyiv time zone.
14. Beyond the assignment: registration shows a one-time recovery key (stored only as a hash). It resets a forgotten password; a signed-in customer can change the password or generate a new key. Sessions of the account end after a reset or a change. The key is not two-factor authentication.

## Main use cases
| Use case | Actor |
|---|---|
| Browse and filter catalogue (sport, level, age category) | Guest, Customer |
| View hall, section, trainer details and schedule | Guest, Customer |
| Register, sign in, sign out | Guest / Customer |
| Edit profile, photo and preferred sports | Customer |
| Book hall or section place | Customer |
| Check out booking (free, pass or simulated payment) | Customer |
| Cancel pending booking | Customer |
| View booking history | Customer |
| Buy, view and cancel pass | Customer |
| View loyalty card and points history | Customer |
| View personal offers | Customer |
| Read notifications | Customer |
| Manage centres, halls, trainers, sections, slots | Administrator |
| Manage pass plans and promotions, publish announcements | Administrator |
| Assign loyalty card tier, search customers, view bookings (read-only) | Administrator |
| Reset a forgotten password with the recovery key; change password or key | Guest / Customer |
| Send reminders, expire unpaid bookings | Scheduler |
