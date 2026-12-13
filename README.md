# Eventora — Event Ticket Booking System

**Discover. Book. Experience.**

Eventora is a full-stack event discovery, ticket reservation, and event administration web application built as part of the **Incubyte Software Craftsperson Apprenticeship** assessment. It provides an authenticated customer workflow for browsing upcoming events, filtering and booking tickets, managing digital ticket bookings, and cancelling reservations, alongside a role-protected **Eventora Studio** administration workspace for managing event catalogs and seat inventory.

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture and Repository Structure](#architecture-and-repository-structure)
- [Database Design](#database-design)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Business Rules and Data Integrity](#business-rules-and-data-integrity)
- [Testing and TDD](#testing-and-tdd)
- [Screenshots](#screenshots)
- [Security Considerations and Known Limitations](#security-considerations-and-known-limitations)
- [My AI Usage](#my-ai-usage)
- [Historical AI Attribution Disclosure](#historical-ai-attribution-disclosure)
- [Original AI Conversation Histories](#original-ai-conversation-histories)
- [Future Improvements](#future-improvements)

---

## Features

### Customer Functionality

- **Registration and login:** Dedicated customer registration and sign-in pages with client-side validation, password visibility toggles, and registration-success banners.
- **Secure authenticated sessions:** JWT-backed session restoration via `GET /api/auth/me`, race-safe unauthorized (`401`) handling, and a session-recovery screen when transient network/server errors occur on reload.
- **Upcoming event discovery:** Chronologically sorted upcoming events dashboard displaying event codes, venues, formatted dates, ticket prices, remaining seats, and availability status badges.
- **Search and advanced filtering:** Search by event name, venue, and category, plus expandable date-range (`startDate`–`endDate`) and price-range (`minPrice`–`maxPrice`) filters with active filter summary chips.
- **Category navigation:** Interactive category tiles (`All Events`, `Music`, `Technology`, `Sports`, `Art`, `Comedy`, `Theatre`, `Education`) paired with curated poster visuals and category alias resolution.
- **Ticket booking workflow:** Accessible booking modal with whole-number ticket quantity controls, exact decimal price calculation, live sold-out/started-event checks, duplicate-submission locks, and uncertain-outcome guidance on ambiguous network failures.
- **Digital ticket wallet & booking history:** `My Bookings` view displaying summary counters (total, confirmed, cancelled) and digital ticket cards with event details, ticket totals, booking timestamps, and cancellation eligibility indicators.
- **Booking cancellation:** Accessible confirmation dialog allowing customers to cancel `CONFIRMED` bookings prior to event start and trigger inventory restoration.
- **Responsive layouts and accessible dialogs:** Mobile-first navigation drawer, keyboard-accessible modal dialogs, focus restoration on dialog dismissal, and `prefers-reduced-motion` CSS support.

### Administrator Functionality

- **Role-protected Eventora Studio dashboard:** `/admin` workspace guarded on both frontend (`AdminRoute`) and backend (`authenticate` + `requireAdmin`) for users with `ADMIN` role.
- **Dashboard summary cards:** Live counts for total upcoming events, total available seats across upcoming events, and sold-out event count.
- **Event creation & editing:** Dedicated forms (`/admin/events/new`, `/admin/events/:id/edit`) with field-level validation, submission locks, and timestamp-preserving edit conversion.
- **Live Event Preview:** Real-time side-by-side preview card rendered alongside the Create/Edit Event form.
- **Event deletion with booking protection:** Confirmation dialog and backend foreign-key protection that blocks deletion (`409 Conflict`) when an event has existing bookings.
- **Seat inventory addition:** Dedicated `Add Seats` dialog with integer overflow checks (`2,147,483,647` ceiling) and atomic capacity updates without overwriting concurrent bookings.
- **Validation and error recovery:** Client-side and Zod server-side validation, 404/409 refresh recovery, and uncertain-outcome handling across mutations.

---

## Technology Stack

### Backend

| Technology | Version / Manifest | Purpose |
|---|---|---|
| **Node.js** | v24.x verified locally | Server runtime |
| **TypeScript** | `^7.0.2` | Strict static typing (`strict`, `noImplicitAny`, `noUnusedLocals`, `noUnusedParameters`) |
| **Express** | `^5.3.0` | HTTP routing and JSON API middleware |
| **PostgreSQL** | Relational DB (`pg` `8.23.1`) | Persistent storage, ACID transactions, row-level locking, and `CHECK` constraints |
| **Prisma ORM & Adapter** | `7.10.1` (`@prisma/client`, `@prisma/adapter-pg`) | Schema migrations, parameterized queries, and decimal monetary precision |
| **Zod** | `^4.6.7` | Strict request body, query parameter, and startup environment validation |
| **JSON Web Tokens** | `jsonwebtoken` `^9.0.3` | `HS256` bearer tokens with issuer, audience, subject, and expiration claims |
| **bcrypt** | `bcryptjs` `^3.0.3` | Salted password hashing (cost factor `12`) |
| **Security & Middleware** | `helmet` `^9.0.0`, `cors` `^2.8.6`, `dotenv` `^18.0.10` | Security headers, origin-restricted CORS, and environment loading |
| **Vitest & Supertest** | `vitest` `^5.1.2`, `supertest` `^7.3.2`, `@vitest/coverage-v8` `5.1.2` | Isolated schema integration tests, HTTP assertions, and V8 coverage |

### Frontend

| Technology | Version / Manifest | Purpose |
|---|---|---|
| **React & React DOM** | `^19.3.1` | Component-based single-page application UI |
| **TypeScript** | `~6.0.3` | Typed components, API contracts, and validation helpers |
| **Vite** | `^8.4.0` (`@vitejs/plugin-react` `^6.3.0`) | Fast development server and optimized production bundle |
| **Tailwind CSS** | `^4.3.5` (`@tailwindcss/vite`) | Utility-first styling and Eventora design tokens |
| **React Router** | `^7.18.7` | Client-side routing and `ProtectedRoute` / `AdminRoute` guards |
| **Lucide Icons** | `^1.90.0` | Consistent vector iconography |
| **Vitest & React Testing Library** | `vitest` `^5.1.2`, `@testing-library/react` `^16.3.3`, `jsdom` `^29.1.1` | Component, hook, routing, and API integration tests |
| **ESLint** | `^10.15.0` | Static code quality and React hooks/refresh linting |

**Why these choices:** Prisma + PostgreSQL provides transactional `SELECT ... FOR UPDATE` row locking, `DECIMAL(12, 2)` precision, and database-enforced `CHECK` constraints for booking integrity; Zod enforces `strictObject` contracts at API boundaries; React + Vite + Vitest keeps UI components, client validation, and automated tests fast and cohesive.

---

## Architecture and Repository Structure

```text
event-ticket-booking/
├── .github/
│   └── workflows/               # Reserved workflow directory
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   └── 20261211223000_init/
│   │   │       └── migration.sql
│   │   ├── migration_lock.toml
│   │   └── schema.prisma
│   ├── src/
│   │   ├── auth/                # Auth routes, Zod schemas, bcrypt service, HS256 JWT helpers
│   │   ├── bookings/            # Booking history & transactional cancellation service/routes
│   │   ├── config/              # Startup environment validation (env.ts)
│   │   ├── events/              # Event CRUD, search, booking & seat addition routes/services
│   │   ├── lib/                 # PrismaClient singleton with PrismaPg adapter & schema path
│   │   ├── middleware/          # authenticate (JWT + DB user) and requireAdmin role guard
│   │   ├── scripts/             # Guarded local CLI admin promotion script (promote-admin.ts)
│   │   ├── app.ts               # Express app wiring (helmet, CORS, JSON parser, API routers)
│   │   └── server.ts            # Startup validation and HTTP listener
│   ├── tests/                   # 20 integration and unit test files (isolated test schema)
│   ├── .env.example
│   ├── .env.test.example
│   ├── package.json
│   ├── prisma.config.ts
│   ├── tsconfig.json
│   └── vitest.config.ts
├── frontend/
│   ├── public/                  # Static favicon
│   ├── src/
│   │   ├── api/                 # Fetch client wrapper with session generation tracking
│   │   ├── assets/posters/      # Optimized WebP category & hero artwork + PROVENANCE.md
│   │   ├── auth/                # AuthProvider context, auth API, validation, useAuth hook
│   │   ├── bookings/            # Bookings API, validation, decimal pricing, cancellation eligibility
│   │   ├── components/          # Reusable UI dialogs, DigitalTicket, EventForm, preview, layout
│   │   ├── events/              # Events API, form/seat/edit helpers, category visual mapping
│   │   ├── pages/               # Route pages (Login, Register, Events, Bookings, Admin, NotFound)
│   │   ├── routes/              # ProtectedRoute and AdminRoute guards
│   │   ├── types/               # Shared TypeScript interfaces
│   │   ├── App.tsx              # Application router tree
│   │   └── main.tsx             # React mount entry point
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── screenshots/                 # Verified application screenshots
├── .gitignore
└── README.md
```

### Architectural Separation and Request Flow

- **Backend layering:** Routes (`*.routes.ts`) parse HTTP parameters and validate bodies/queries via Zod schemas (`*.schema.ts`), delegating business rules and Prisma transactions to service modules (`*.service.ts`). Middleware (`authenticate` and `requireAdmin`) separates identity verification and role authorization from business logic.
- **Transaction boundaries:** Booking creation, seat addition, event updates modifying seat inventory, and booking cancellation each execute inside `prisma.$transaction(...)` blocks using atomic conditional updates or PostgreSQL `FOR UPDATE` row locks.
- **Frontend layering:** `src/api/client.ts` centralizes HTTP requests, JSON parsing, error normalization (`ApiError`), and stale-session `401` detection; `AuthProvider` manages token persistence (`sessionStorage`) and profile restoration; pages compose reusable components and domain validation helpers.

```mermaid
flowchart LR
  UI["React SPA (Vite / Tailwind)"] -->|"HTTPS / JSON + Bearer JWT"| API["Express API (Helmet + CORS)"]
  API -->|"Zod strictObject"| Val["Request Validation"]
  API -->|"JWT + DB lookup"| Auth["authenticate & requireAdmin"]
  Val --> Svc["Domain Services (auth, events, bookings)"]
  Auth --> Svc
  Svc -->|"Prisma ORM & $transaction"| DB[("PostgreSQL (public / test schemas)")]
```

---

## Database Design

Defined in `backend/prisma/schema.prisma` and `backend/prisma/migrations/20261211223000_init/migration.sql`:

- **`User`:** Stores `id` (UUID primary key), `name`, unique `email`, `passwordHash`, `role` (`Role` enum: `USER` | `ADMIN`, defaulting to `USER`), `createdAt`, and `updatedAt`.
- **`Event`:** Stores `id` (UUID primary key), unique `eventCode`, `name`, `venue`, `category`, `dateTime`, `ticketPrice` (`DECIMAL(12, 2)`), `availableSeats` (`INTEGER`), `createdAt`, and `updatedAt`. Indexed on `dateTime` and `category`.
- **`Booking`:** Stores `id` (UUID primary key), `userId` (FK → `User.id`), `eventId` (FK → `Event.id`), `ticketCount` (`INTEGER`), `totalPrice` (`DECIMAL(12, 2)` snapshot captured at booking time), `bookedAt`, and `status` (`BookingStatus` enum: `CONFIRMED` | `CANCELLED`, defaulting to `CONFIRMED`). Indexed on `userId` and `eventId`.
- **Database constraints:**
  - Unique constraints on `User.email` and `Event.eventCode`.
  - Foreign keys `Booking_userId_fkey` and `Booking_eventId_fkey` configured with `ON DELETE RESTRICT ON UPDATE CASCADE`, preventing deletion of events or users referenced by bookings.
  - PostgreSQL `CHECK` constraints: `Event_availableSeats_check` (`"availableSeats" >= 0`), `Event_ticketPrice_check` (`"ticketPrice" >= 0`), `Booking_ticketCount_check` (`"ticketCount" > 0`), and `Booking_totalPrice_check` (`"totalPrice" >= 0`).

```mermaid
erDiagram
  User ||--o{ Booking : "places"
  Event ||--o{ Booking : "has"

  User {
    string id PK
    string name
    string email UK
    string passwordHash
    Role role
    datetime createdAt
    datetime updatedAt
  }

  Event {
    string id PK
    string eventCode UK
    string name
    string venue
    string category
    datetime dateTime
    decimal ticketPrice
    int availableSeats
    datetime createdAt
    datetime updatedAt
  }

  Booking {
    string id PK
    string userId FK
    string eventId FK
    int ticketCount
    decimal totalPrice
    datetime bookedAt
    BookingStatus status
  }
```

---

## Getting Started

Run the frontend and backend development servers in **two separate terminals**. No Docker configuration or automatic seed script is included in the repository.

### 1. Prerequisites

- **Node.js** (v24.x recommended; v24.13.0 verified) and **npm**
- **PostgreSQL** running locally on `127.0.0.1:5432`
- **Git**

### 2. Clone the Repository

```bash
git clone <repository-url>
cd event-ticket-booking
```

### 3. Install Dependencies

Install backend and frontend dependencies separately:

```bash
(cd backend && npm ci)
```

```bash
(cd frontend && npm ci)
```

### 4. Create the PostgreSQL Role and Database

Connect to PostgreSQL as a superuser (`psql`) and create the application role, database, and isolated `public` and `test` schemas using a strong placeholder password of your choice:

```sql
CREATE ROLE event_app WITH LOGIN PASSWORD 'YOUR_DATABASE_PASSWORD';
CREATE DATABASE event_ticket_booking OWNER event_app;
\c event_ticket_booking
CREATE SCHEMA IF NOT EXISTS public AUTHORIZATION event_app;
CREATE SCHEMA IF NOT EXISTS test AUTHORIZATION event_app;
```

### 5. Configure Environment Files

Generate two independent random secrets (at least 32 bytes each) for development and testing:

```bash
node -e 'console.log(require("crypto").randomBytes(48).toString("hex"))'
```

Create the local backend and frontend environment files from templates:

```bash
(cd backend && cp .env.example .env && cp .env.test.example .env.test)
```

Edit `backend/.env` and `backend/.env.test` to replace `YOUR_DATABASE_PASSWORD` and the `REPLACE_WITH_*` placeholders with your PostgreSQL password and freshly generated `JWT_SECRET` values.

Configure the frontend environment file:

```bash
(cd frontend && cp .env.example .env)
```

### 6. Generate Prisma Client and Apply Database Migrations

From `backend/`:

```bash
npx prisma generate
npx prisma migrate deploy
```

To prepare the isolated `test` schema for running backend automated tests, temporarily apply the migration using the `test` schema URL (or run `DATABASE_URL="postgresql://event_app:YOUR_DATABASE_PASSWORD@127.0.0.1:5432/event_ticket_booking?schema=test" npx prisma migrate deploy` from `backend/`).

### 7. Start the Backend and Frontend Servers

**Terminal 1 — Backend API (`http://localhost:3000`):**

```bash
cd backend
npm run dev
```

Verify the backend health endpoint:

```bash
curl http://localhost:3000/api/health
```

Expected response (`200 OK`):

```json
{
  "status": "ok",
  "message": "Event Ticket Booking API is running"
}
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

### 8. Register a Customer and Provision a Local Administrator

1. **Register a customer:** Use the UI at `http://localhost:5173/register` (or `POST /api/auth/register`) to create an account. All self-registered accounts receive the `USER` role.
2. **Promote a local administrator:** Registration cannot assign `ADMIN`. First register the account `admin@example.com` through the registration page. Then use the guarded local promotion script from `backend/` (restricted to `127.0.0.1`, database `event_ticket_booking`, and `schema=public`):

   ```bash
   cd backend
   npm run admin:promote -- admin@example.com
   ```

3. **Create demonstration events:** Sign in with the promoted administrator account, navigate to `/admin` (**Eventora Studio**), and click **Create Event** (`/admin/events/new`) to add upcoming events through the UI or `POST /api/events`.

### Production Build Commands (Optional Local Verification)

```bash
(cd backend && npm run build && npm start)
(cd frontend && npm run build && npm run preview)
```

---

## Environment Variables

### `backend/.env.example` (Development)

| Variable | Required | Example Placeholder | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | `postgresql://event_app:YOUR_DATABASE_PASSWORD@127.0.0.1:5432/event_ticket_booking?schema=public` | PostgreSQL URL (`postgresql:`/`postgres:`) with valid schema identifier (`^[a-zA-Z_][a-zA-Z0-9_]*$`). |
| `JWT_SECRET` | Yes | `REPLACE_WITH_GENERATED_SECRET` | `HS256` signing secret; startup rejects missing values, values `< 32` UTF-8 bytes, or `REPLACE_WITH_*` placeholders. |
| `PORT` | No (default `3000`) | `3000` | Integer port (`1`–`65535`). |
| `CORS_ORIGIN` | No (default `http://localhost:5173`) | `http://localhost:5173` | Exact HTTP/HTTPS origin allowed by CORS. |

### `backend/.env.test.example` (Automated Test Suite)

| Variable | Required | Example Placeholder | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | `postgresql://event_app:YOUR_DATABASE_PASSWORD@127.0.0.1:5432/event_ticket_booking?schema=test` | Enforced by `backend/tests/setup.ts`: must target `127.0.0.1:5432`, user `event_app`, DB `/event_ticket_booking`, and `schema=test`. |
| `JWT_SECRET` | Yes | `REPLACE_WITH_SEPARATE_TEST_SECRET` | Separate `>= 32`-byte secret not starting with `REPLACE_WITH_`. |

> **Warning:** Backend integration tests truncate tables in the `test` schema (`backend/tests/setup.ts` guards against non-`test` schemas). Never point test configurations or manual truncation commands at `schema=public` or production data.

### `frontend/.env.example`

| Variable | Required | Example Value | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | No (default `http://localhost:3000/api`) | `http://localhost:3000/api` | Base URL for backend API requests. |

---

## API Documentation

All protected endpoints require an `Authorization: Bearer <token>` header.

| Method | Route | Auth | Role | Purpose |
|---|---|---|---|---|
| `GET` | `/api/health` | No | Public | Service health check |
| `POST` | `/api/auth/register` | No | Public | Register a new `USER` account |
| `POST` | `/api/auth/login` | No | Public | Authenticate user and issue `HS256` JWT |
| `GET` | `/api/auth/me` | Yes | `USER` / `ADMIN` | Fetch current authenticated user profile |
| `GET` | `/api/events` | Yes | `USER` / `ADMIN` | List upcoming events (`dateTime > now`), sorted ascending |
| `GET` | `/api/events/search` | Yes | `USER` / `ADMIN` | Filter upcoming events by name, venue, category, date, and price |
| `POST` | `/api/events` | Yes | `ADMIN` | Create a new event |
| `PUT` | `/api/events/:id` | Yes | `ADMIN` | Update an existing event (blocks direct seat changes if bookings exist) |
| `DELETE` | `/api/events/:id` | Yes | `ADMIN` | Delete an event without bookings (`409` if bookings exist) |
| `POST` | `/api/events/:id/book` | Yes | `USER` / `ADMIN` | Book tickets atomically for an upcoming event |
| `POST` | `/api/events/:id/add-seats` | Yes | `ADMIN` | Atomically add seats to an event |
| `GET` | `/api/bookings/me` | Yes | `USER` / `ADMIN` | List authenticated user's bookings (newest first) |
| `POST` | `/api/bookings/:id/cancel` | Yes | `USER` / `ADMIN` | Cancel user's own confirmed booking before event start |

### Request Payloads, Alias Compatibility, and Validation Errors

- **Booking (`POST /api/events/:id/book`):**
  - Canonical payload: `{ "ticketCount": 2 }`
  - Supported compatibility alias: `{ "tickets": 2 }`
  - Ambiguous payloads containing **both** `ticketCount` and `tickets` (or unknown keys) are rejected with `400 Bad Request` (`"Invalid booking details"`), because `bookEventSchema` uses a `z.union` of two `z.strictObject` schemas.
- **Seat addition (`POST /api/events/:id/add-seats`):**
  - Canonical payload: `{ "seatCount": 25 }`
  - Supported compatibility alias: `{ "seats": 25 }`
  - Ambiguous payloads containing **both** `seatCount` and `seats` (or unknown keys) are rejected with `400 Bad Request` (`"Invalid seat addition details"`).
- **Search query parameters (`GET /api/events/search`):** Optional strict query params `name`, `venue`, `category` (exact case-insensitive match), `startDate` / `endDate` (ISO 8601 datetime with offset), `minPrice` / `maxPrice` (decimal string matching `^\d+(\.\d{1,2})?$`). Rejects `minPrice > maxPrice` or `startDate > endDate` with `400`.
- **Common HTTP error statuses:** `400` (Zod validation failure or booking price overflow), `401` (missing/invalid/expired JWT or invalid login), `403` (non-admin on admin route or cancelling another user's booking), `404` (missing event or booking), `409` (duplicate email/eventCode, insufficient seats, past/started event, already cancelled, booked-event deletion, seat capacity overflow, or direct inventory edit after bookings exist).

### Concise Request Examples

```bash
# Book tickets using canonical payload
curl -X POST http://localhost:3000/api/events/00000000-0000-0000-0000-000000000001/book \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ticketCount": 2}'

# Add seats using supported compatibility alias
curl -X POST http://localhost:3000/api/events/00000000-0000-0000-0000-000000000001/add-seats \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"seats": 20}'
```

---

## Business Rules and Data Integrity

- **Positive whole-number quantities:** Both `ticketCount` (`tickets`) and `seatCount` (`seats`) require integers between `1` and `2,147,483,647`.
- **Inventory availability & upcoming-event enforcement:** `bookEvent` executes inside `prisma.$transaction` (`ReadCommitted`) using a conditional atomic `tx.event.updateMany` (`dateTime > now` AND `availableSeats >= ticketCount`) to decrement seats under PostgreSQL's row lock before inserting the booking. Concurrent requests competing for the last seats serialize at the database row lock and fail cleanly with `409` instead of overselling.
- **Monetary precision & price snapshots:** `ticketPrice` is validated to `0`–`9,999,999,999.99` with `<= 2` decimal places (`DECIMAL(12, 2)`). At booking time, `totalPrice` is computed with `Prisma.Decimal.mul(ticketCount)` (checked against `9,999,999,999.99`; rollback with `400` on overflow) and stored as an immutable snapshot on `Booking`.
- **Booking ownership & cancellation rules:** `cancelUserBooking` verifies `booking.userId === userId` (`403` otherwise), rejects repeated cancellation (`409`), enforces `event.dateTime > now` (`409` after start), atomically transitions `CONFIRMED` → `CANCELLED` via conditional `updateMany`, and restores `availableSeats` within the same transaction while guarding against exceeding `2,147,483,647`.
- **Admin mutations & deletion protection:** Only `ADMIN` users can create, update, delete, or replenish events. `updateEvent` acquires a `FOR UPDATE` lock and blocks changing `availableSeats` directly once bookings exist (`409`), directing administrators to `POST /api/events/:id/add-seats`. `deleteEvent` relies on `ON DELETE RESTRICT` to block deleting events with existing bookings (`409`).
- **Seat addition overflow protection:** `addSeats` acquires a `FOR UPDATE` row lock via `lockEvent`, sums `availableSeats` + `CONFIRMED` booked tickets, and rejects additions exceeding `2,147,483,647` (`409`).

---

## Testing and TDD

### Development Methodology (RED–GREEN–REFACTOR)

Features and safeguards were developed incrementally with test-first commits followed by minimal implementations and hardening refactors:
- **Verified RED → GREEN payload alias sequence:**
  - **RED (`416ce33`):** Added 32 integration tests for `tickets` and `seats` payload aliases (`backend/tests/events.book.test.ts`, `backend/tests/events.add-seats.test.ts`), with recorded output: `3` expected failures and `55` passing tests.
  - **GREEN (`2fb744a`):** Implemented union normalization in `backend/src/events/event.schema.ts`, with recorded output: all `58` targeted integration tests passing.
- **Browser-confirmed regression fix (`09e1da5`):** During live Chromium verification, dismissing the cancellation dialog via **Keep Booking** or `Escape` lost trigger focus because React disabled the button synchronously on open. Focus capture and safe restoration were implemented in `BookingsPage.tsx`, verified by 3 new page-level regression tests and re-confirmed in desktop and mobile Chromium.
- **Additional representative backend/frontend sequences:** User registration (`110d7ea` → `f6d080e`), transactional booking (`970bb8c` → `90060ff`), row-locking concurrency fix (`2077663` → `4d81dac`), authentication race hardening (`0802e29` → `47ec807`), and booking refresh error recovery (`76483b3` → `3f7497c`).

*Evidence note:* Earlier commits (`7d0591f`–`605fc59`) demonstrate test-first cadence via commit subjects and diff ordering rather than saved historical test logs, and not every utility or styling refactor followed a separate RED–GREEN commit pair.

### Test & Coverage Commands

```bash
# Backend
(cd backend && npm test)
(cd backend && npm run test:coverage)

# Frontend
(cd frontend && npm test)
(cd frontend && npm run test:coverage)
(cd frontend && npm run lint)
```

### Verified Automated Test Baseline

See the full [Test Report](TEST_REPORT.md) for the complete requirements traceability matrix, coverage breakdown, TDD commit pairs, and browser verification details.

| Suite | Test Files | Passing Tests |
|---|---:|---:|
| **Backend** | 20 | 202 |
| **Frontend** | 39 | 904 |
| **Total** | **59** | **1,106** |

### Verified Code Coverage (Vitest V8)

Combined weighted coverage is calculated from aggregated covered and total instrumentation counts (`sum(covered) / sum(total)`), **not** an unweighted average of backend and frontend percentages:

| Metric | Backend (`covered / total`) | Frontend (`covered / total`) | Combined Weighted (`covered / total`) |
|---|---:|---:|---:|
| **Statements** | `92.08%` (`314 / 341`) | `93.98%` (`1,577 / 1,678`) | **`93.66%`** (`1,891 / 2,019`) |
| **Branches** | `86.81%` (`158 / 182`) | `90.07%` (`1,261 / 1,400`) | **`89.70%`** (`1,419 / 1,582`) |
| **Functions** | `98.18%` (`54 / 55`) | `97.65%` (`291 / 298`) | **`97.73%`** (`345 / 353`) |
| **Lines** | `92.08%` (`314 / 341`) | `94.80%` (`1,551 / 1,636`) | **`94.33%`** (`1,865 / 1,977`) |

### Additional Verified Checks

- **Production builds & frontend lint:** Backend TypeScript build (`npm run build`), frontend TypeScript + Vite build (`npm run build`), and frontend ESLint (`npm run lint`) passed prior to the documentation milestone.
- **Dependency audit:** Read-only `npm audit --json` runs verified **`0` known vulnerabilities** in `backend` (`398` dependencies) and `frontend` (`299` dependencies).
- **Live browser verification vs. automated/blocked checks:** Customer discovery, booking, ticket wallet, cancellation, and administrator Eventora Studio workflows (plus responsive mobile layouts) were verified in a live browser against the running backend and PostgreSQL database, with the temporary QA event deleted cleanly afterward. Keyboard accessibility and booking error recovery are verified via automated React Testing Library tests and targeted Chromium checks; reduced-motion media emulation was not directly toggled in live browser tooling (`prefers-reduced-motion` is verified via CSS rules and component tests). No formal WCAG certification is claimed.

---

## Screenshots

Verified live-browser captures from the Eventora desktop (`1024×640`) and mobile (`473×1024`) experiences using synthetic QA accounts and events.

### Authentication

| Sign In | Create Account |
|---|---|
| ![Eventora split-screen login page with email and password fields](screenshots/01-login-desktop.png) | ![Eventora split-screen registration page with full name, email, password, and confirmation fields](screenshots/02-register-desktop.png) |
| Split-screen Eventora sign-in screen with password visibility toggle (`01-login-desktop.png`). | Split-screen registration with 8-character / 72-byte validation hints (`02-register-desktop.png`). |

### Event Discovery

| Homepage Hero | Event Discovery Grid | Advanced Filters |
|---|---|---|
| ![Eventora homepage hero banner, primary search bar, and category strip](screenshots/03-homepage-hero.png) | ![Eventora category tiles and upcoming event cards with date badges and prices](screenshots/04-event-discovery.png) | ![Eventora expanded advanced filters panel with venue, category, date range, and price range fields](screenshots/05-advanced-filters.png) |
| Cinematic hero banner, search bar, and navigation (`03-homepage-hero.png`). | Category tiles and poster-first event cards (`04-event-discovery.png`). | Expandable venue, category, date, and price filters (`05-advanced-filters.png`). |

### Booking and Digital Tickets

| Ticket Booking Dialog | Digital Ticket Wallet | Cancellation Confirmation |
|---|---|---|
| ![Eventora Book Tickets modal showing Demo Music Festival quantity stepper and calculated total price](screenshots/06-booking-dialog.png) | ![Eventora My Bookings digital ticket wallet showing booking summary cards and confirmed ticket](screenshots/07-digital-ticket-wallet.png) | ![Eventora Cancel Booking confirmation dialog with Keep Booking and Confirm Cancellation actions](screenshots/08-cancellation-dialog.png) |
| Accessible booking modal with live decimal total (`06-booking-dialog.png`). | Summary counters and confirmed digital ticket (`07-digital-ticket-wallet.png`). | Accessible cancellation confirmation modal (`08-cancellation-dialog.png`). |

### Eventora Studio (Administrator)

| Manage Events Dashboard | Create Event & Live Preview |
|---|---|
| ![Eventora Studio Manage Events administrator dashboard showing summary cards and upcoming events](screenshots/09-admin-dashboard.png) | ![Eventora Studio Create Event form paired with live event card preview](screenshots/10-create-event.png) |
| Administrator workspace with summary metrics (`09-admin-dashboard.png`). | Create Event form with real-time Live Event Preview (`10-create-event.png`). |

| Edit Event & Live Preview | Add Seats Dialog | Delete Event Dialog |
|---|---|---|
| ![Eventora Studio Edit Event form prefilled with event details and live preview](screenshots/11-edit-event.png) | ![Eventora Studio Add Seats dialog showing current seats, seat increment input, and projected total](screenshots/12-add-seats.png) | ![Eventora Studio Delete Event confirmation dialog noting booking protection](screenshots/13-delete-event.png) |
| Prefilled Edit Event view (`11-edit-event.png`). | Atomic Add Seats dialog with projected total (`12-add-seats.png`). | Delete Event confirmation with booking guard (`13-delete-event.png`). |

### Responsive Mobile Experience

| Mobile Homepage & Categories | Mobile Digital Ticket Wallet |
|---|---|
| ![Mobile Eventora homepage showing hero actions, search controls, and two-column category tiles](screenshots/14-mobile-homepage.png) | ![Mobile My Bookings screen showing stacked summary cards and digital ticket card](screenshots/15-mobile-tickets.png) |
| Responsive mobile discovery and category grid (`14-mobile-homepage.png`). | Responsive mobile booking summary and ticket card (`15-mobile-tickets.png`). |

---

## Security Considerations and Known Limitations

### Implemented Safeguards

- **Password security:** `bcryptjs` with cost factor `12` and explicit 72-byte UTF-8 ceiling on registration/login inputs.
- **JWT validation:** `HS256`-only verification (`algorithms: ["HS256"]`), `1h` expiration, issuer/audience checks, and non-placeholder `>= 32`-byte secret validation at startup.
- **Database-backed authorization:** `authenticate` re-queries the user's current `id` and `role` from PostgreSQL on every request; `requireAdmin` fails closed.
- **Strict input validation:** Zod `z.strictObject` schemas reject unexpected fields and enforce numeric/decimal bounds.
- **Ownership & transactional integrity:** Server-side booking ownership checks, parameterized Prisma queries (`$queryRaw` tagged template for `FOR UPDATE`), `helmet()` headers, and strict `CORS_ORIGIN` validation.

### Known Limitations

- **Frontend `sessionStorage` token storage:** Storing the bearer JWT in `sessionStorage` simplifies SPA authentication and isolates tabs, but would expose the token if an XSS vulnerability were ever introduced (no unsafe HTML sinks were identified during the bounded source review).
- **No API rate limiting:** Endpoints (including `/api/auth/login` and `/api/auth/register`) do not currently enforce request rate limits.
- **Login response timing difference:** `loginUser` returns early when an email does not exist without executing a dummy `bcrypt.compare`, creating a minor timing difference between unknown emails and wrong passwords.
- **No server-side idempotency keys:** On ambiguous network errors during booking, cancellation, seat addition, or event creation, the frontend locks duplicate clicks and displays an uncertain-outcome recovery message advising the user to refresh before retrying, rather than sending client-generated idempotency keys.
- **Reduced-motion emulation & accessibility scope:** `prefers-reduced-motion` behavior relies on Tailwind `motion-reduce:` utilities and component checks rather than a live OS-emulated browser toggle, and no formal WCAG compliance audit/certification has been performed.

---

## My AI Usage

This project used AI engineering assistants in defined roles throughout development, with all architecture, business rules, test coverage, and final submission decisions remaining the developer's responsibility.

### Tools and Roles

- **ChatGPT:** Used for project planning, architecture and database design guidance, TDD workflow guidance, implementation assistance, prompt preparation, debugging assistance, code/test review, and verification/documentation planning.
- **Gemini / Antigravity:** Used during confirmed interactive sessions for initial project setup support, frontend implementation and testing, the Eventora UI redesign, backend payload-alias and security/accessibility test hardening, live browser verification, repository/security audits, and documentation drafting.
- **Amazon Q:** Used to a limited extent during original backend development; **not** used during original frontend development. Original Amazon Q conversation records are no longer accessible, so exact Amazon Q-assisted commits cannot be established and are not reconstructed here.

### Reflection on AI Impact and Engineering Discipline

- **Acceleration with guardrails:** AI assistants accelerated boilerplate setup, Zod schema drafting, UI component styling, and repetitive test scaffolding, allowing more time to focus on transactional integrity, error recovery, and accessibility details.
- **Verification over trust:** AI-generated suggestions were never treated as automatically correct. Every backend invariant, concurrency edge case, and UI flow required independent automated tests (1,106 tests across 59 files), static builds/linting, and live browser verification—which caught real issues such as the cancellation dialog focus-loss bug (`09e1da5`) and payload-alias edge cases (`416ce33` / `2fb744a`).
- **Bounded scope & ownership:** AI work was constrained to explicit milestone scopes, reviewed against actual files and command output, and audited before submission so the final codebase remains fully understood and maintainable by the developer.

---

## Historical AI Attribution Disclosure

To maintain complete accuracy rather than fabricating or rewriting published history:
- Earlier development commits did not consistently include the assessment's required `Co-authored-by: AI Tool Name <AI@users.noreply.github.com>` trailers.
- Prior to S3, **117 of 132 commits reachable from the feature branch lacked AI co-author trailers, and the initial published root commit (`603da5d`) contained a `ChatGPT` trailer with a single empty-line separator instead of two empty lines.
- During Milestone S2.3B, **9 unpushed commits** on `feature/eventora-ui-redesign` (`5b25ef5`–`416ce33`) were corrected via deterministic `git commit-tree` replay to use the required two-empty-line separator before existing `Gemini` and `ChatGPT` trailers, while preserving all original source trees, author/committer identities, timestamps, and commit ordering.
- All **14 unpushed commits** (`5b25ef5`–`09e1da5`) now have compliant AI trailer formatting.
- Published `main` and `origin/main` (`605fc59`) were intentionally preserved without rewriting or force-pushing, because exact per-commit attribution across the earlier commits (especially limited `Amazon Q` backend sessions) could not be independently verified from available logs.
- This disclosure is provided for transparency only; it does not replace the assessment's trailer requirement or claim full historical attribution compliance across published commits.

---

## Original AI Conversation Histories

This public repository showcases the Eventora application,
automated tests, screenshots and technical documentation.

The private assessment submission contains the same application
source code, together with three original Gemini / Antigravity
session transcripts (1,821 JSONL records) and 19 associated
media attachments, with targeted privacy redactions.

These conversation records are intentionally excluded from
the public repository to protect privacy.

A complete ChatGPT conversation export was not available
for inclusion. Original Amazon Q conversation records are
also unavailable. No missing conversations have been
reconstructed or fabricated.

These limitations and the historical AI attribution gaps
are documented in the private assessment submission.
Full conversation-history compliance is not claimed.

---

## Future Improvements

The following enhancements are outside the current implemented scope and represent sensible next steps for production deployment:

- Containerized production deployment (e.g., Docker Compose / managed PostgreSQL) and CI pipeline workflows in `.github/workflows/`.
- Endpoint rate limiting on authentication and mutation routes (`express-rate-limit` or gateway throttling).
- `HttpOnly`, `Secure`, `SameSite` cookie-based session tokens with CSRF protection instead of `sessionStorage` JWT storage.
- Server-side `Idempotency-Key` support for booking, cancellation, and event creation retries.
- Constant-time dummy hash comparison on unknown login emails and structured operational logging/metrics.
- Independent WCAG accessibility audit and live reduced-motion browser test coverage.
