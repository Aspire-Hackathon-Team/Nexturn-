# NexTurn — Smart Appointment & Real-Time Queue Management Platform

> **Your Turn. Without the Wait.**

NexTurn is a dual-experience React + Vite + Tailwind CSS frontend application featuring:
1. **Public Customer Booking Portal** (discovery, business details, slot-validated multi-step booking flow, confirmation summary, live queue token tracking, my bookings, login/register, profile).
2. **Protected Admin Operations Console (`/admin/*`)** (dedicated login, overview dashboard with charts, live queue command center, appointments CRUD, day/week calendar, customers directory, staff roster, services catalog, business hours/breaks/holidays, notifications center, reports & CSV export, and settings).

---

## Setup & Run

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Route Map

### Customer Portal (Public)
| Route | Description |
| --- | --- |
| `/` | Landing page with hero search, token lookup, categories, featured businesses, how it works |
| `/businesses` | Directory with search, category tabs, neighborhood & service filters, sorting |
| `/businesses/:id` | Business details, live queue summary, services, staff, hours, reviews & review form |
| `/book/:businessId` | Validated 5-step booking flow (enforces opening hours, shifts, breaks, holidays, overlaps) |
| `/booking-confirmation` | Generated booking reference (`NXT-XXXXXX`) & queue token with live queue shortcut |
| `/queue/:token` | Customer live queue tracker (e.g. `/queue/H-103`, `/queue/H-104`, `/queue/D-202`) |
| `/my-bookings` | Manage upcoming, completed, and cancelled bookings (reschedule & cancel) |
| `/login` | Customer demo sign-in |
| `/register` | Customer demo registration |
| `/profile` | Personal details & saved locations |

### Admin Operations Console (Protected)
| Route | Description |
| --- | --- |
| `/admin/login` | Dedicated admin login (separate from customer auth) |
| `/admin` | Overview KPIs, appointment trends chart, queue activity, upcoming bookings, staff & activity |
| `/admin/queue` | Live Queue control (Start/Pause/Resume, Delay notice, Call Next, Serve, Complete, Skip, Recall, No Show, Priority, Walk-in) |
| `/admin/appointments` | Search, filter, sort, paginate, create, edit, confirm, reschedule, cancel appointments |
| `/admin/calendar` | Interactive Day and Week schedule grid |
| `/admin/customers` | Customer directory, profile drawer, booking history, add/edit |
| `/admin/staff` | Staff roster, shifts, availability toggles, assigned services, add/edit/remove |
| `/admin/services` | Services catalog with duration, price, visibility, assigned staff |
| `/admin/business` | Business profile, opening hours matrix, daily breaks, holidays |
| `/admin/notifications` | In-app notifications feed & delivery channel overview |
| `/admin/reports` | Completion/cancellation rates, peak hours & staff charts, CSV export |
| `/admin/settings` | Queue rules, booking rules, notification preferences, demo auto-simulation & reset |

---

## Demo Accounts & Shared State

- **Admin Console (`/admin/login`)**: Pre-filled demo credentials (`ops@harborviewclinic.example` / any 4+ character password).
- **Customer Portal (`/login`)**: Defaults to `amira.hassan@example.com` (matches seeded bookings).
- **Live Queue Sync**: Both the Admin Console and Customer Portal read from the same `NexTurnContext` state persisted in `localStorage` (`nexturn_demo_state_v1`). Actions in `/admin/queue` (such as Call Next, Pause, Delay, Complete, Skip, Priority) immediately reflect on `/queue/:token`.
- **Reset Demo Data**: Open `/admin/settings` and click **Reset demo data** to restore initial sample records.

> **Important Note on Mock Data**: All businesses, bookings, queues, and analytics are client-side demo records stored in browser `localStorage`. Wait times are clearly labeled as estimates. SMS, WhatsApp, and Web Push integrations are marked as future backend integrations.

---

## Future Backend Integration Points

1. **Auth & RBAC**: Replace `src/context/AuthContext.jsx` with JWT/session endpoints enforcing admin vs. customer permissions server-side.
2. **Real-Time Queue Transport**: Replace `NexTurnContext` local mutations + deterministic simulation with WebSockets or Server-Sent Events (SSE) emitting token status events.
3. **Database & Transactional Booking**: Move `src/services/bookingService.js` slot validation inside a database transaction (`UNIQUE (staff_id, date, time)` or range exclusion constraints) to prevent double-booking under concurrency.
4. **Notification Workers**: Connect `booking_confirmed`, `turn_approaching`, `called`, `rescheduled`, and `cancelled` events to Web Push, SMS (Twilio/SNS), or WhatsApp Business API queues.
5. **Maps & Geolocation**: Swap the styled location card in `BusinessDetailsPage.jsx` with Google Maps Platform or Mapbox using business coordinates.
