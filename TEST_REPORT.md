# Test Report — Eventora (Event Ticket Booking System)

## 1. Report Introduction

- **Project:** Eventora — Event Ticket Booking System (`Discover. Book. Experience.`)
- **Assessment:** Incubyte Software Craftsperson Apprenticeship
- **Testing Objectives:** Verify functional correctness, transactional inventory consistency, authentication and role-based authorization boundaries, responsive usability, accessibility behavior, build integrity, and dependency hygiene across the full-stack application.
- **Application Scope:**
  - **Backend (`backend/`):** Express 5 + TypeScript REST API backed by PostgreSQL and Prisma 7 (`auth`, `events`, `bookings`, startup config validation, and guarded local admin promotion CLI).
  - **Frontend (`frontend/`):** React 19 + TypeScript + Vite + Tailwind CSS SPA covering registration/login, event discovery and filtering, ticket booking, digital ticket wallet and cancellation, and Eventora Studio administrator workflows.
- **Tested Application Source Baseline:** Commit `09e1da5` (`09e1da5156c328c71448cac0fbf90a83f1604154`) on `feature/eventora-ui-redesign`. Subsequent documentation commits (`3721e75` for `README.md`, `50f8a2b` for `screenshots/`, and this S5 report) do **not** modify any application source code, tests, schemas, dependencies, or configurations.
- **Test Execution Window:** Incremental automated test development and verification ran across **December 11–13, 2026**, with final coverage, regression, and live browser QA checks completed on **December 13, 2026** on original application commit `9a7d6bc`, before the bounded S2.3B commit-message correction. Its replacement `09e1da5` preserves the identical application source tree.

---

## 2. Testing Strategy

Eventora uses a layered verification strategy distinguishing automated checks, live browser runs, and manual inspection:

- **RED–GREEN–REFACTOR (Automated):** Features and bug fixes were developed test-first, pairing failing integration or component tests with minimal implementations and subsequent hardening refactors.
- **Backend Unit & Integration Testing (Automated, Real PostgreSQL):** Vitest + Supertest suites run serially (`fileParallelism: false`) against an isolated PostgreSQL `test` schema (`backend/tests/setup.ts`), exercising real SQL constraints, Prisma transactions, row locks, JWT verification, and bcrypt hashing without mocking PostgreSQL. Unit tests in `config.test.ts` and `promote-admin.test.ts` isolate startup config parsing and CLI guardrails.
- **Transaction & Concurrency Testing (Automated, Real PostgreSQL):** `backend/tests/events.inventory.test.ts`, `events.book.test.ts`, `events.add-seats.test.ts`, and `bookings.cancel.test.ts` use `Promise.all` concurrent requests to validate row-level locking, overbooking prevention, overflow guards, and transaction rollbacks.
- **Frontend Component & Integration Testing (Automated, Mocked API):** Vitest + React Testing Library + `jsdom` suites (`39` files) test pages, dialogs, forms, routing guards, validation helpers, API client race safety, and accessibility attributes using mocked API responses/fetch stubs.
- **Authenticated Live Browser Verification (Manual/Scripted Chromium):** End-to-end verification in Chromium against the running Express backend, Vite frontend, and live PostgreSQL `public` schema for both customer (S1.5 + focus regression re-check) and administrator (S1.6) workflows.
- **Responsive & Accessibility Checks (Automated + Live Chromium):** Tested keyboard navigation, skip links, focus trapping, `Escape` dismissal, focus restoration, live announcements (`role="alert"`, `aria-live="polite"`), and multiple desktop/tablet/mobile viewports.
- **Security, Build & Dependency Verification (Automated + Manual Audit):** TypeScript builds, Vite bundling, ESLint, read-only `npm audit`, and historical secret/application security audits (S2.2).

---

## 3. Test Environment

| Component | Verified Version / Configuration |
|---|---|
| **Node.js** | `v24.13.0` |
| **npm** | `11.6.2` |
| **PostgreSQL** | `18.x` (local `127.0.0.1:5432`) |
| **TypeScript** | Backend `^7.0.2`; Frontend `~6.0.3` |
| **Prisma** | `7.10.1` (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) |
| **React / React DOM** | `^19.3.1` |
| **Vitest** | `^5.1.2` |
| **Supertest** | `^7.3.2` |
| **React Testing Library** | `^16.3.3` (`@testing-library/user-event` `^14.6.15`, `@testing-library/jest-dom` `^8.0.0`) |
| **jsdom** | `^29.1.1` |
| **Coverage Provider** | `@vitest/coverage-v8` `5.1.2` |
| **Live Browser QA** | Chromium (desktop & mobile emulation) against live local backend and PostgreSQL |

### Test Database Isolation

`backend/tests/setup.ts` loads `backend/.env.test` (`override: true`) and enforces strict pre-test guards before any test executes:
- Hostname must be `127.0.0.1`, port `5432`, username `event_app`, database `/event_ticket_booking`, and query parameter `schema=test`.
- `JWT_SECRET` must be at least `32` UTF-8 bytes and must not begin with `REPLACE_WITH_`.
- Backend Vitest runs with `fileParallelism: false` so integration suites cleanly reset and exercise the isolated `test` schema without colliding with `public` development data.

---

## 4. Automated Test Execution Summary

Verified baseline recorded on original commit `9a7d6bc`, whose source-identical replacement is `09e1da5` (not re-executed during S5 documentation work):

| Suite | Test Files | Passed Tests | Failed Tests |
|---|---:|---:|---:|
| **Backend** | 20 | 202 | 0 |
| **Frontend** | 39 | 904 | 0 |
| **Combined** | **59** | **1,106** | **0** |

### Verification Commands

```bash
# Automated test suites
(cd backend && npm test)
(cd frontend && npm test)

# V8 coverage reports
(cd backend && npm run test:coverage)
(cd frontend && npm run test:coverage)

# Builds, lint, and read-only dependency audit
(cd backend && npm run build && npm audit --json)
(cd frontend && npm run build && npm run lint && npm audit --json)
```

---

## 5. Coverage Report

Source: existing `backend/coverage/coverage-summary.json` and `frontend/coverage/coverage-summary.json` generated by `@vitest/coverage-v8` from the application source at original commit `9a7d6bc`, preserved unchanged in `09e1da5`.

Combined weighted coverage is computed directly from raw instrumentation totals rather than averaging suite percentages:

$$\text{Combined \%} = \frac{\text{Covered}_{\text{backend}} + \text{Covered}_{\text{frontend}}}{\text{Total}_{\text{backend}} + \text{Total}_{\text{frontend}}} \times 100$$

| Metric | Backend (`covered / total`) | Frontend (`covered / total`) | Combined Weighted (`covered / total`) |
|---|---:|---:|---:|
| **Statements** | `92.08%` (`314 / 341`) | `93.98%` (`1,577 / 1,678`) | **`93.66%`** (`1,891 / 2,019`) |
| **Branches** | `86.81%` (`158 / 182`) | `90.07%` (`1,261 / 1,400`) | **`89.70%`** (`1,419 / 1,582`) |
| **Functions** | `98.18%` (`54 / 55`) | `97.65%` (`291 / 298`) | **`97.73%`** (`345 / 353`) |
| **Lines** | `92.08%` (`314 / 341`) | `94.80%` (`1,551 / 1,636`) | **`94.33%`** (`1,865 / 1,977`) |

*(Note: Frontend `coverage-summary.json` reports `94.8` for lines (`1551/1636 = 94.8044%`), displayed as `94.80%` above.)*

### Uncovered Areas Identified from Coverage Artifacts

- **Backend:**
  - `src/server.ts` (`0/4` lines, `0/1` functions): Process bootstrap listener (`app.listen`), covered during live server startup rather than Vitest imports of `src/app.ts`.
  - `src/lib/prisma.ts` (`8/10` lines, `3/6` branches): Startup error branches when `DATABASE_URL` is missing or invalid before Prisma client instantiation.
  - `src/events/event.routes.ts` (`79/90` lines, `26/37` branches) and `src/bookings/booking.routes.ts` (`12/14` lines, `1/2` branches): Defensive `500` unexpected database failure catch blocks and fallback error branches.
  - `src/config/env.ts` (`24/27` lines, `30/34` branches) and `src/scripts/promote-admin.ts` (`22/22` lines, `13/15` branches): Minor defensive fallback branches.
- **Frontend:**
  - `src/auth/useAuth.ts` (`3/4` lines, `1/2` branches): Guard throw when `useAuth` is called outside `<AuthProvider>`.
  - `src/components/RouterLink.tsx` (`3/6` branches), `src/pages/NotFoundPage.tsx` (`2/4` branches), `src/components/HeroBanner.tsx` (`4/5` lines, `2/3` branches): Conditional props/fallback branches.
  - Interactive dialogs and pages (`DeleteEventDialog.tsx` `75.00%` branches, `RegisterPage.tsx` `87.93%` lines / `81.81%` branches, `AddSeatsDialog.tsx` `82.35%` branches, `EventsPage.tsx` `84.78%` branches, `BookingsPage.tsx` `88.54%` branches): Defensive null/type guards and secondary edge-state branches.

---

## 6. Assessment Requirements Traceability Matrix

| Domain | Requirement | Implementation | Test Files | Verification Method | Result & Limitations |
|---|---|---|---|---|---|
| **Auth** | Registration | `backend/src/auth/auth.routes.ts`, `auth.service.ts`, `auth.schema.ts` | `backend/tests/auth.test.ts`, `auth.validation.test.ts` | Automated PostgreSQL integration + S1.5 live browser | **Pass** |
| **Auth** | Duplicate email rejection | Unique `User.email` + `P2002` → `409` | `backend/tests/auth.test.ts` | Automated PostgreSQL integration | **Pass** |
| **Auth** | Login & invalid credentials | `POST /api/auth/login`, `bcrypt.compare`, uniform `401` | `backend/tests/auth.login.test.ts` | Automated PostgreSQL integration + live browser | **Pass** (minor timing diff on unknown email) |
| **Auth** | JWT authentication | `backend/src/auth/jwt.ts`, `middleware/auth.middleware.ts` | `backend/tests/jwt.test.ts`, `auth.middleware.test.ts` | Automated integration | **Pass** |
| **Auth** | Administrator authorization | `backend/src/middleware/admin.middleware.ts`, `promote-admin.ts` | `backend/tests/admin.middleware.test.ts`, `promote-admin.test.ts` | Automated integration/unit + S1.5/S1.6 live browser | **Pass** |
| **Events** | Unique event codes | Unique `Event.eventCode` + `P2002` → `409` | `backend/tests/events.create.test.ts`, `events.update.test.ts` | Automated PostgreSQL integration | **Pass** |
| **Events** | Event creation & editing | `POST /api/events`, `PUT /api/events/:id` | `backend/tests/events.create.test.ts`, `events.update.test.ts` | Automated integration + S1.6 live browser | **Pass** |
| **Events** | Event deletion & booked-event protection | `DELETE /api/events/:id`, `ON DELETE RESTRICT` → `409` | `backend/tests/events.delete.test.ts`, `frontend/src/pages/AdminEventsPage.test.tsx` | Automated integration/unit; unbooked delete in S1.6 | **Pass** (booked-event delete verified via automated tests, not final live admin session) |
| **Events** | Upcoming event discovery | `GET /api/events` (`dateTime > now`, asc) | `backend/tests/events.list.test.ts` | Automated integration + S1.5 live browser | **Pass** |
| **Events** | Name, venue & category search | `GET /api/events/search` (escaped `contains` / exact `category`) | `backend/tests/events.search.test.ts` | Automated integration + S1.5 live browser | **Pass** |
| **Events** | Date-range & price-range filtering | `startDate`, `endDate`, `minPrice`, `maxPrice` Zod validation | `backend/tests/events.search.test.ts`, `frontend/src/pages/EventsPage.search.test.tsx` | Automated integration + S1.5 live browser | **Pass** |
| **Booking** | Positive whole-number & invalid quantities | `bookEventSchema` (`int`, `1..2147483647`), DB `CHECK` | `backend/tests/events.book.test.ts`, `frontend/src/bookings/bookingValidation.test.ts` | Automated integration/unit + S1.5 live browser | **Pass** |
| **Booking** | Insufficient inventory & sold-out events | Conditional `updateMany` (`availableSeats >= ticketCount`) → `409` | `backend/tests/events.book.test.ts`, `frontend/src/pages/EventsPage.test.tsx` | Automated integration/unit + S1.5 live browser | **Pass** |
| **Booking** | Past-event restrictions | `dateTime > now` in `bookEvent` & UI checks | `backend/tests/events.book.test.ts`, `frontend/src/components/BookingDialog.test.tsx` | Automated integration/unit | **Pass** |
| **Booking** | Atomic decrement, snapshots, precision & concurrency | `prisma.$transaction`, `Prisma.Decimal`, row locking (`DECIMAL(12,2)`) | `backend/tests/events.book.test.ts`, `events.inventory.test.ts` | Automated concurrent PostgreSQL integration | **Pass** (no server idempotency key) |
| **Booking** | `tickets` & `ticketCount` aliases | `bookEventSchema` strict union + rejects combined payload | `backend/tests/events.book.test.ts` | Automated integration (`416ce33` → `2fb744a`) | **Pass** |
| **Booking** | Booking ownership | `Booking.userId` scoped to `res.locals.user.id` | `backend/tests/bookings.list.test.ts`, `bookings.cancel.test.ts` | Automated integration | **Pass** |
| **Cancel** | Booking history | `GET /api/bookings/me` (`bookedAt desc`) | `backend/tests/bookings.list.test.ts` | Automated integration + S1.5 live browser | **Pass** |
| **Cancel** | Owner-only cancellation | `booking.userId !== userId` → `403` | `backend/tests/bookings.cancel.test.ts` | Automated integration | **Pass** |
| **Cancel** | Before event start & repeated cancellation | `dateTime > now` & `status === "CONFIRMED"` → `409` | `backend/tests/bookings.cancel.test.ts`, `events.inventory.test.ts` | Automated integration + S1.5 live browser | **Pass** |
| **Cancel** | Atomic restoration & concurrency | `$transaction` (`updateMany` booking + `increment` seats) | `backend/tests/bookings.cancel.test.ts`, `events.inventory.test.ts` | Automated concurrent PostgreSQL integration + S1.5 | **Pass** |
| **Seats** | Positive seat additions & aliases | `addSeatsSchema` (`seatCount` / `seats`), strict union | `backend/tests/events.add-seats.test.ts` | Automated integration (`416ce33` → `2fb744a`) | **Pass** |
| **Seats** | Overflow protection & booking preservation | `lockEvent` (`FOR UPDATE`), sum + `seatCount <= MAX_SEATS` | `backend/tests/events.add-seats.test.ts`, `events.inventory.test.ts` | Automated integration + S1.6 live browser | **Pass** (mid-flight duplicate click blocked in live S1.6; covered by component tests) |
| **Frontend** | Auth workflows, protected & admin guards | `AuthProvider.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, `ProtectedRoute.tsx`, `AdminRoute.tsx` | `frontend/src/auth/AuthProvider.test.tsx`, `auth.api.test.ts`, `LoginPage.test.tsx`, `RegisterPage.test.tsx`, `RouteGuards.test.tsx`, `App.test.tsx` | Automated RTL/Vitest + S1.5/S1.6 live browser | **Pass** |
| **Frontend** | Event filtering & booking dialogs | `EventFilters.tsx`, `EventsPage.tsx`, `BookingDialog.tsx` | `frontend/src/pages/EventsPage*.test.tsx`, `BookingDialog.test.tsx`, `CategoryNavigation.test.tsx` | Automated RTL/Vitest + S1.5 live browser | **Pass** |
| **Frontend** | Ticket wallet, cancellation & admin forms | `BookingsPage.tsx`, `DigitalTicket.tsx`, `CancelBookingDialog.tsx`, `AdminEventsPage.tsx`, `AdminEventFormPage.tsx`, `EventForm.tsx`, `AddSeatsDialog.tsx`, `DeleteEventDialog.tsx` | `BookingsPage.test.tsx`, `CancelBookingDialog.test.tsx`, `DigitalTicket.test.tsx`, `AdminEventsPage.test.tsx`, `AdminEventFormPage.test.tsx`, `AdminEventEditPage.test.tsx`, `EventForm.test.tsx`, `AddSeatsDialog.test.tsx`, `DeleteEventDialog.test.tsx` | Automated RTL/Vitest + S1.5/S1.6 live browser | **Pass** |
| **Frontend** | Error recovery, responsive layouts & focus restoration | `uncertainOutcome` locks, Tailwind breakpoints, trigger focus capture/restore | `EventsPage.test.tsx`, `BookingsPage.test.tsx`, `AdminEventsPage.test.tsx`, `AppLayout.test.tsx` | Automated RTL/Vitest + S1.5/S1.6 + `09e1da5` Chromium re-check | **Pass** (live reduced-motion toggle blocked) |

---

## 7. Genuine TDD Evidence

### Representative Historical RED → GREEN Sequences

Commit-history ordering provides verified TDD cadence across backend and frontend development. Historical commits prior to `416ce33` record test-first commits by subject and diff without archived terminal failure logs; `416ce33` → `2fb744a` explicitly records both RED and GREEN test counts.

| Feature / Fix | RED Commit | GREEN Commit | Observed Scope from Commit Diffs |
|---|---|---|---|
| **User registration** | `110d7ea` | `f6d080e` | Added `backend/tests/auth.test.ts` (`46` lines) before implementing `auth.routes.ts`, `auth.schema.ts`, `auth.service.ts` |
| **Transactional booking** | `970bb8c` | `90060ff` | Added `backend/tests/events.book.test.ts` (`293` lines) before implementing `bookEvent` & routes |
| **Booking concurrency** | `2077663` | `4d81dac` | Added `backend/tests/events.inventory.test.ts` (`294` lines) before adding transactional `FOR UPDATE` row locking |
| **Frontend API client** | `bb18bb1` | `14e6957` | Added `frontend/src/api/client.test.ts` (`199` lines) before implementing `apiRequest` in `client.ts` |
| **Booking dialog** | `c7ec194` | `726e022` | Added `frontend/src/components/BookingDialog.test.tsx` (`432` lines) before implementing accessible `BookingDialog.tsx` |
| **Admin Add Seats dialog** | `0f164e4` | `1d9454d` | Added `frontend/src/components/AddSeatsDialog.test.tsx` (`457` lines) before implementing `AddSeatsDialog.tsx` |
| **Payload aliases (`tickets`/`seats`)** | `416ce33` | `2fb744a` | Added `32` tests (`events.book.test.ts`, `events.add-seats.test.ts`); **recorded RED:** `3` expected failures, `55` passing → **recorded GREEN:** `58` targeted tests passing |

### Browser-Confirmed Regression Fix (`09e1da5`)

- During S1.5 live Chromium verification, dismissing the cancellation confirmation modal via **Keep Booking** or `Escape` failed to restore focus to the triggering **Cancel Booking** button because `BookingsPage.tsx` disabled trigger buttons synchronously when opening the dialog (causing Chromium to blur the disabled button).
- **Fix & Regression Coverage (`09e1da5`):** `BookingsPage.tsx` (`+37` lines) captures `document.activeElement` prior to opening the dialog and restores focus after dismissal once React re-enables the button; `BookingsPage.test.tsx` (`+95` lines) added 3 page-level regression tests, followed by re-verification in desktop and mobile Chromium (all `904` frontend tests passing). *(No synthetic failing-before-fix RED screenshot or commit is fabricated for this issue.)*

---

## 8. Live Customer Browser Verification (S1.5 + Focus Re-Verification)

- **Original S1.5 Customer Verification (`77` checks; `75` passed, `1` failed, `1` blocked):** Executed in Chromium against the running application and PostgreSQL database, exercising customer registration and form validation, login and reload session persistence, customer-only route restrictions (`/admin` blocked), upcoming event discovery, search and advanced filters, sold-out event restrictions, ticket quantity stepper and decimal price calculation, booking confirmation, booking history persistence, booking cancellation and seat inventory restoration, keyboard navigation, dialog focus trapping, `Escape` dismissal, and mobile navigation/ticket wallet layouts.
- **Defect Identified & Re-Verified Separately:** S1.5 uncovered the cancellation trigger focus-loss defect on dialog dismissal. After implementing the fix and 3 automated regression tests at commit `09e1da5`, **Keep Booking** and `Escape` focus restoration were re-verified separately in both desktop and mobile Chromium.

---

## 9. Live Administrator Browser Verification (S1.6)

- **Summary:** **96** checks planned — **94 passed**, **0 failed**, **2 blocked**.
- **Verified in live Chromium:** Administrator authentication, Eventora Studio dashboard metrics, Create Event form and validation, Live Event Preview, Edit Event prefilling and updates, Add Seats dialog and inventory persistence, unbooked Event deletion, dialog keyboard accessibility (`Escape`, focus behavior), responsive desktop/mobile layouts, and logout + post-logout route protection.
- **Database Cleanup Verified:** The temporary S1.6 QA event was deleted cleanly after testing, restoring the administrator dashboard to **`5` events**, **`258` available seats**, and **`1` sold-out event** (captured in [09-admin-dashboard.png](screenshots/09-admin-dashboard.png)).
- **Explicitly Blocked / Automated-Only Items:**
  1. **Reduced-motion browser emulation (`Blocked`):** Live Chromium tooling did not toggle `prefers-reduced-motion: reduce`; CSS `motion-reduce:` rules and component checks cover reduced-motion styling.
  2. **Mid-flight duplicate seat-addition (`Blocked`):** Network-timing interception during an active `Add Seats` request was not reproduced mid-flight in the live browser; duplicate-submission locking and `uncertainOutcome` handling are verified via `frontend/src/pages/AdminEventsPage.test.tsx` and `frontend/src/components/AddSeatsDialog.test.tsx`.
  3. **Booked-event deletion protection:** Verified via automated PostgreSQL integration (`backend/tests/events.delete.test.ts`) and frontend unit/integration tests (`frontend/src/pages/AdminEventsPage.test.tsx`) rather than the final live S1.6 browser run.

---

## 10. Responsive and Accessibility Verification

- **Tested Browser Viewports:** `1440×900`, `1024×768`, `768×1024`, `375×812`, and `320×568` across live customer and administrator browser QA. *(Note: captured PNG artifacts in `screenshots/` are sized `1024×640` for desktop and `473×1024` for mobile based on browser capture window dimensions, distinct from the responsive viewport test matrix.)*
- **Verified Accessibility Behaviors:**
  - Skip-to-main-content link (`#main-content`) in `AppLayout.tsx` (`AppLayout.test.tsx`).
  - Explicit form `<label>` associations, `role="alert"` validation/error announcements, and `aria-live="polite"` price updates (`BookingDialog.tsx`).
  - Modal `role="dialog"`, initial focus placement, `Escape` dismissal (blocked while submitting), and cancellation trigger focus restoration (`09e1da5`).
  - Overflow-safe responsive card grids, mobile navigation drawer, and minimum touch-target sizing (`min-h-[44px]`).
- **Scope Note:** No formal third-party WCAG certification is claimed.

---

## 11. Security and Integrity Verification

- **Application & Database Safeguards Verified:**
  - Password hashing (`bcryptjs` cost `12`, 72-byte limit) and `HS256` JWT validation (`iss`, `aud`, `sub`, `exp`, `>= 32`-byte secret).
  - Database-backed user & `ADMIN` role lookup on every protected request; registration `z.strictObject` rejects unexpected fields such as `role`.
  - Booking ownership enforcement (`403`), transaction rollbacks on price overflow (`400`) or invalid cancellation (`409`), atomic `updateMany` / `SELECT ... FOR UPDATE` row locks, and `2,147,483,647` integer overflow bounds.
  - Startup `validateConfig` (`env.ts`), origin-restricted CORS, `helmet()` headers, and guarded `admin:promote` (`127.0.0.1` + `public` schema only).
- **Historical Secret Audit (S2.2):** Scanned all `371` unique Git blobs (`360` UTF-8 text blobs; `11` `.webp` image binaries excluded from text scanning) across `132` commits — **`0` genuine credentials, `.env` files, or private keys** found in Git history.
- **Previously Verified Dependency Audits (S2.2):** Read-only `npm audit --json` reported **`0` vulnerabilities** in `backend` (`398` dependencies) and **`0` vulnerabilities** in `frontend` (`299` dependencies).
- **Disclaimer:** Passing tests, `0` known npm advisories, and static security review do **not** guarantee zero undiscovered vulnerabilities or substitute for comprehensive penetration testing.

---

## 12. Build and Code Quality Verification

Previously verified prior to documentation milestones S3–S5 (not re-run during S5):
- **Backend TypeScript build:** `cd backend && npm run build` (`tsc` strict compilation) — passed.
- **Frontend production build:** `cd frontend && npm run build` (`tsc -b && vite build`) — passed.
- **Frontend ESLint:** `cd frontend && npm run lint` — passed.
- **Dependency audits:** `npm audit --json` (`backend` and `frontend`) — `0` vulnerabilities.
- **Git whitespace checks:** `git --no-pager diff --check` verified clean on documentation updates.

---

## 13. Known Limitations and Blocked Checks

1. **Reduced-motion live browser emulation:** Not toggled via live browser DevTools/OS emulation in S1.6; verified via CSS `motion-reduce:` rules and component checks.
2. **Mid-flight duplicate seat-addition in live browser:** Covered in Vitest/RTL tests rather than live network throttling.
3. **No formal WCAG accessibility certification.**
4. **No comprehensive external penetration testing.**
5. **No server-side `Idempotency-Key` guarantee:** Frontend locks duplicate clicks and guides users to refresh on uncertain network outcomes.
6. **API rate limiting:** Not implemented; noted as future production hardening.
7. **Frontend `sessionStorage` JWT storage:** Standard SPA token storage; relies on absence of XSS vectors (no unsafe HTML sinks were identified during the bounded source review).
8. **Minor login timing difference:** `loginUser` exits early when an email is not registered rather than running a dummy bcrypt comparison.
9. **General testing caveat:** Passing `1,106` automated tests establishes strong regression confidence for tested paths but cannot prove the absence of all defects.

---

## 14. Screenshot Evidence

Verified live browser screenshots are committed under `screenshots/` (created in `50f8a2b`) and showcased in [README.md](README.md#screenshots):

- **Authentication:** [`01-login-desktop.png`](screenshots/01-login-desktop.png), [`02-register-desktop.png`](screenshots/02-register-desktop.png)
- **Event Discovery:** [`03-homepage-hero.png`](screenshots/03-homepage-hero.png), [`04-event-discovery.png`](screenshots/04-event-discovery.png), [`05-advanced-filters.png`](screenshots/05-advanced-filters.png)
- **Booking & Digital Tickets:** [`06-booking-dialog.png`](screenshots/06-booking-dialog.png), [`07-digital-ticket-wallet.png`](screenshots/07-digital-ticket-wallet.png), [`08-cancellation-dialog.png`](screenshots/08-cancellation-dialog.png)
- **Eventora Studio (Admin):** [`09-admin-dashboard.png`](screenshots/09-admin-dashboard.png), [`10-create-event.png`](screenshots/10-create-event.png), [`11-edit-event.png`](screenshots/11-edit-event.png), [`12-add-seats.png`](screenshots/12-add-seats.png), [`13-delete-event.png`](screenshots/13-delete-event.png)
- **Mobile Responsive:** [`14-mobile-homepage.png`](screenshots/14-mobile-homepage.png), [`15-mobile-tickets.png`](screenshots/15-mobile-tickets.png)

---

## 15. Conclusion

Based on verified evidence at application baseline `09e1da5`, Eventora demonstrates strong functional, transactional, and UI reliability:
- **`1,106` passing automated tests across `59` test files** (`202` backend + `904` frontend) with **`94.33%` combined weighted line coverage** (`92.08%` backend, `94.80%` frontend) and **`89.70%` combined weighted branch coverage**.
- Verified end-to-end customer (`77` checks + focus regression re-verification) and administrator (`94/96` passed, `2` blocked, `0` failed) browser workflows, strict Zod/database constraints, and transactional concurrency safeguards, alongside documented security/production-hardening limitations.
- **Assessment compliance caveat:** This report covers technical verification of the application. Full assessment compliance is **not** claimed here because historical AI co-author attribution gaps on published commits and unavailable original Amazon Q backend histories remain documented unresolved items pending final packaging (`prompts/` in S6).
