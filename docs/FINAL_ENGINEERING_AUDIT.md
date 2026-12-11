# StagePass — Final Principal Engineer Code Audit & Production Readiness Review

## 1. Executive Summary

- **Initial Audit Assessment**: **Ready after minor fixes (2 CRITICAL, 3 HIGH, 3 MEDIUM, 1 LOW findings)**.
- **Post-Remediation Verdict**: **READY FOR SUBMISSION**.

During the independent read-only audit of `D:\AssSubmission`, the core transactional booking and cancellation engine (`BookingsRepository`) proved fundamentally sound, using PostgreSQL `SELECT ... FOR UPDATE` row locks, conditional atomic seat updates, and `Prisma.Decimal` math. However, the audit uncovered **two critical production defects** that would have caused real failures under concurrent traffic or clean production builds:

1. **`AUD-01` (CRITICAL)**: `EventsService.update` read `totalSeats` and `availableSeats` outside a transaction and wrote both columns back unconditionally—causing a lost-update race condition that could overwrite concurrent ticket deductions and allow overselling.
2. **`AUD-09` (CRITICAL)**: `backend/tsconfig.build.json` inherited `"incremental": true` alongside `nest-cli.json` `"deleteOutDir": true`, causing `nest build` after edits to emit a partial `dist/` directory missing unmodified modules (`dist/users/users.module.js`), crashing `node dist/main` at runtime.

Both critical issues—along with all confirmed HIGH and MEDIUM findings (`AUD-02` through `AUD-07`)—were remediated with regression tests and verified against PostgreSQL, Vitest, ESLint, production builds, and a live browser walkthrough.

---

## 2. Repository Inspection Coverage

### Directories Inspected
- Root configuration & docs: `.gitignore`, `README.md`
- Backend source & config: `backend/src/**`, `backend/test/**`, `backend/prisma/**`, `backend/package.json`, `backend/package-lock.json`, `backend/tsconfig.json`, `backend/tsconfig.build.json`, `backend/nest-cli.json`, `backend/eslint.config.mjs`, `backend/.env.example`, `backend/render.yaml`
- Frontend source & config: `frontend/src/**`, `frontend/public/**`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/tsconfig*.json`, `frontend/eslint.config.js`, `frontend/.env.example`, `frontend/.gitignore`, `frontend/vercel.json`
- Documentation & transparency artifacts: `docs/test-report.md`, `docs/screenshots/*.png`, `prompts/README.md`, `prompts/antigravity-session-transcript.jsonl`

### Files Fully Read vs. Inventoried
- **Fully read and line-audited**: All backend source modules (`auth/*`, `bookings/*`, `events/*`, `users/*`, `common/*`, `config/*`, `health/*`, `prisma/*`), `schema.prisma`, `migration.sql`, `seed.ts`, all backend e2e/unit tests, `frontend/src/services/api/client.ts`, `frontend/src/hooks/*`, `frontend/src/context/*`, `frontend/src/app/*`, `frontend/src/pages/*`, `frontend/src/components/events/*`, `frontend/src/components/forms/*`, `frontend/src/components/bookings/*`, `frontend/.gitignore`, `frontend/index.html`, `README.md`, and `docs/test-report.md`.
- **Inventoried / scanned only**: `node_modules/`, `backend/dist/`, `frontend/dist/`, `backend/coverage/`, `package-lock.json`, binary `.jpg`/`.png` assets, and the 652 KB `prompts/antigravity-session-transcript.jsonl` (excluded from source modification and scanned/verified for presence and format).
- **Local untracked files verified gitignored**: `backend/.env`, `backend/.env.test`, `frontend/.env`.

---

## 3. Architecture Review

### Backend (`backend/src/`)
- **Clean Layered Separation**: Controllers (`auth.controller.ts`, `events.controller.ts`, `bookings.controller.ts`, `health.controller.ts`) remain thin HTTP adapters delegating to services (`AuthService`, `EventsService`, `BookingsService`, `UsersService`) and isolated data-access providers (`UsersRepository`, `EventsRepository`, `BookingsRepository`).
- **Module Boundaries**: `BookingsModule` cleanly exposes both `EventBookingController` (`@Controller('events')` for `POST :id/book`) and `BookingsController` (`@Controller('bookings')`), avoiding circular dependencies between `EventsModule` and `BookingsModule`.
- **Cross-Cutting Concerns**: Global `ValidationPipe` (`whitelist: true, transform: true`), `GlobalHttpExceptionFilter` (standardizing HTTP & Prisma `P2002`/`P2003`/`P2025` errors without stack leaks), `JwtAuthGuard`, `RolesGuard`, and `validateEnvironment` startup schema checks.
- **Finding Identified**: `EventsService.update` previously read-modified-wrote outside a transaction (`AUD-01`), and `AuthController` applied `ThrottlerGuard` globally including `GET /api/auth/me` (`AUD-07`). Both were fixed.

### Frontend (`frontend/src/`)
- **Modular Structure**: Clean separation across `app/`, `pages/`, `components/{layout,common,events,bookings,forms}/`, `hooks/`, `services/api/`, `schemas/`, `types/`, `context/`, and `utils/`.
- **State & Resilience**: TanStack Query manages server state cleanly with disabled mutation retries (`retry: false`) on booking/cancellation and `AbortController` `55s` request timeouts in `client.ts` (raised from `25s` in `215b0ba` for free-tier cold starts).
- **Findings Identified**: Missing React `ErrorBoundary` (`AUD-06`), stale auth state if a `401` occurs mid-session (`AUD-06`), missing seat refresh on booking timeout (`AUD-06`), missing `<img>` `onError` fallback (`AUD-06`), and a Fast Refresh lint warning from exporting `useAuth` inside `AuthContext.tsx` (`AUD-07`). All were fixed.

---

## 4. Booking Engine Review

- **Concurrent Booking Protection (`backend/src/bookings/bookings.repository.ts`)**:
  - Executes inside `this.prisma.$transaction(async (tx) => { ... })`.
  - Acquires an exclusive row lock immediately via `SELECT id, event_date, ticket_price, available_seats FROM events WHERE id = ${eventId} FOR UPDATE`.
  - Re-checks `event_date <= new Date()` and `available_seats < tickets` **after** acquiring the lock.
  - Performs an atomic conditional decrement (`tx.event.updateMany({ where: { id: eventId, availableSeats: { gte: tickets } }, data: { availableSeats: { decrement: tickets } } })`) and inserts the `Booking` within the same transaction.
  - Verified under concurrent `Promise.all` PostgreSQL tests (10-way contention for 3 seats, 2-way contention for 3 seats with 2 tickets each, and 2-way contention for exact 2 last seats).
- **Idempotency (`Idempotency-Key`)**:
  - Uniquely scoped per `(userId, idempotencyKey)` in PostgreSQL (`bookings_user_id_idempotency_key_key`).
  - Checked inside the locked transaction so concurrent identical retries serialize on the event row lock and return the existing booking without double-deducting seats.
  - **Audit Remediation (`AUD-02`)**: Added key length validation (`<= 128` chars) and payload mismatch rejection (`existing.tickets !== tickets` throws `409 Conflict`).
- **Cancellation Correctness**:
  - Locks the booking row (`SELECT ... FROM bookings WHERE id = ${bookingId} FOR UPDATE`), verifies ownership (`403` for non-owner), verifies `status !== CANCELLED` (`409` for double cancel), locks the event row (`FOR UPDATE`), checks `event_date > now` (`400` if started), conditionally updates `status = 'CANCELLED' WHERE status = 'CONFIRMED'`, and atomically increments `availableSeats` by `booking.tickets`.
  - Verified via 5-way simultaneous `Promise.all` cancellation requests (`1` succeeds, `4` return `409 Conflict`, seats restored once).
- **Financial Integrity**:
  - Database columns use PostgreSQL `DECIMAL(10, 2)` and backend arithmetic uses `Prisma.Decimal.mul(tickets)`, avoiding IEEE-754 floating-point drift (`49.99 * 3 = 149.97`).
  - `ticketPriceAtBooking` snapshots the locked event price at checkout and remains immutable when event prices are later updated.

---

## 5. Database Review

- **Schema & Constraints ([schema.prisma](file:///d:/AssSubmission/backend/prisma/schema.prisma), [migration.sql](file:///d:/AssSubmission/backend/prisma/migrations/20261210160031_init/migration.sql))**:
  - Unique constraints on `users.email`, `events.event_code`, `bookings.booking_reference`, and `(bookings.user_id, bookings.idempotency_key)`.
  - Indexes on `events(event_date)`, `events(category)`, `events(name)`, `events(venue)`, `bookings(user_id, booked_at)`, and `bookings(event_id, status)`.
  - PostgreSQL `CHECK` constraints enforce `ticket_price >= 0`, `total_seats > 0`, `available_seats >= 0 AND available_seats <= total_seats`, `tickets > 0`, `ticket_price_at_booking >= 0`, and `total_price >= 0`.
  - Foreign keys use `ON DELETE RESTRICT` to prevent deleting users or events with booking history.
- **Database Isolation & Seeding**:
  - Development uses `event_booking_dev` (`.env`) and automated e2e tests force `.env.test` (`event_booking_test`) via `backend/test/setup-env.ts`.
  - [seed.ts](file:///d:/AssSubmission/backend/prisma/seed.ts) is idempotent via `upsert` and restricts dev admin/demo user creation to `NODE_ENV !== 'production'`.

---

## 6. Security Review

- **Authentication**: Passwords hashed with `bcrypt` (cost `10`), `passwordHash` omitted from all API responses and `UsersRepository.findSafeById` projections, `RegisterDto` + `UsersRepository.createStandardUser` enforce `Role.USER` regardless of client-supplied body fields, `JwtStrategy` re-fetches user existence on every request, and `JWT_SECRET` requires `>= 16` chars at startup.
- **Authorization**: `JwtAuthGuard` + `RolesGuard` enforce `ADMIN` role on `POST/PUT/DELETE /api/events`, `GET /api/events/admin/all`, and `POST /api/events/:id/add-seats`; booking ownership is enforced on `GET /api/bookings/me` and `POST /api/bookings/:id/cancel`.
- **Application Security**: `helmet()` security headers, `FRONTEND_URL`-restricted CORS (hardcoded localhost fallback removed in `AUD-04`), `@SkipThrottle()` scoped so `ThrottlerGuard` protects `login`/`register` (`AUD-07`), parameterized Prisma queries (`$queryRaw` tagged templates safely bind parameters), and `GlobalHttpExceptionFilter` scrubs unhandled 500 details.
- **Token Storage Trade-off**: JWTs are stored in browser `localStorage` and sent as `Authorization: Bearer` tokens to support cross-origin Vercel + Render deployments without third-party cookie blocking; mitigated via React output escaping and Helmet headers, and clearly documented in `README.md`.
- **Production Dependency Audit (`npm audit --omit=dev`)**:
  - Backend: `8` advisories (`2 moderate`, `5 high`, `1 critical`) in `prisma` CLI transitive deps (`deepmerge-ts`, `effect`) and `bcrypt@5.1.1` install-time `@mapbox/node-pre-gyp -> tar/rimraf/glob` (build-time only, not executed at runtime).
  - Frontend: `1` high advisory (`zod <4.6.6` `GHSA-mrhx-c7xc-m3w5` requiring major upgrade to `zod@4.x`; browser-only form validation).

---

## 7. API Review

All 12 required endpoints plus `/api/health` and `/api/events/admin/all` are implemented with matching HTTP methods, status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), `ParseUUIDPipe` parameter validation, and standardized error payloads (`{ success: false, statusCode, message, error, timestamp, path }`). Upper-bound numeric constraints (`AUD-03`) and inverted search range validation (`AUD-05`) were added during audit remediation.

---

## 8. Frontend Review

- **Visual & Functional Fidelity**: Matches the Google Stitch design tokens and layouts across Event Discovery, Event Details & Checkout, Authentication, My Bookings, Admin Portal, and mobile (`390x844`) layouts.
- **Resilience**: `55s` timeout handling, retry banners, loading skeletons, empty states, disabled states for sold-out/past/unauthenticated booking, duplicate submission locks, `Idempotency-Key` checkout, React `ErrorBoundary`, `401` session cleanup, image fallbacks, and bottom-right toast positioning.

---

## 9. Testing Review

- **Backend Unit (`npm test`)**: `2` suites, `5` tests passed (`RolesGuard`: `3` tests; `configureApp` proxy `trust proxy`, `ThrottlerGuard` IP isolation, and trailing-slash CORS normalization: `2` tests). Unit coverage of service/repository classes remains concentrated in `test:e2e`.
- **Backend E2E (`npm run test:e2e`)**: `3` suites, `22` tests passed against real PostgreSQL `event_booking_test`, covering auth, RBAC, event CRUD, multi-filter search, monetary precision, price history preservation, idempotency (including mismatch rejection), concurrent seat contention (10-way, partial, exact-last-2, and concurrent admin edit + booking), and 5-way concurrent cancellation.
- **Frontend (`npm test`)**: `4` files, `15` tests passed using Vitest + React Testing Library + `user-event` (`fetch` stubbed at HTTP boundary), including event-date validity, upper numeric bounds, and negative search-price validation.
- **Live Browser Verification**: Full end-to-end flows and `390x844` mobile layout verified against running `node dist/main` + `vite preview` + PostgreSQL `event_booking_dev`.

---

## 10. Code Quality Review

- **Source Comment / TODO / `FIXME` Scan**: `0` matches across `backend/src`, `backend/test`, `backend/prisma`, `frontend/src`.
- **Config / `.gitignore` Comment Scan**: `0` matches (after cleaning `frontend/.gitignore`).
- **`console.log` Scan (non-test source)**: `0` matches.
- **Hardcoded `localhost` Scan (non-test source)**: `0` matches (after removing default in `env.validation.ts`).
- **TypeScript & ESLint**: `0` errors and `0` warnings across both `backend` and `frontend`.

---

## 11. Documentation Review

- `README.md` covers architecture (Mermaid diagrams), tech stack & trade-offs, database design, API endpoints, reproducible local setup, visible demo credentials and login instructions, real screenshots, test results, deployment instructions (`render.yaml`, `backend/render.yaml`, `frontend/vercel.json`, `npm run admin:create`), `My AI Usage` (Antigravity, GitHub Copilot, Google Stitch MCP, Image Generation Subagent), and future improvements.
- `docs/test-report.md` aligns with verified test execution results (`42` total automated tests).
- `docs/screenshots/` contains 5 genuine application screenshots.
- `prompts/antigravity-session-transcript.jsonl` preserves the unedited compact Antigravity JSONL export through commit `82fc263` (`640` lines, with `74` `truncated_fields` entries whose full payloads live in runtime subagent/`transcript_full.jsonl` logs, and local-dev credential strings safely redacted); later GitHub publishing and post-audit turns are not included because the session remains active and subagent logs are stored externally.

---

## 12. Git Review

- Fresh repository on `main` initialized `2026-12-10`, with descriptive TDD-ordered commits (`chore:`, `test:`, `feat:`, `fix:`, `docs:`).
- Following explicit repository-owner history cleanup, commits on `main` (`0af8ff3..215b0ba`) are authored and committed solely by `Rathlavath Shivaraj <shivarajrathod12345@gmail.com>` with `0` `Co-authored-by` trailers (pre-rewrite commit `bc76166` is preserved locally on `backup/before-removing-ai-coauthor`).
- No `.env`, `node_modules`, `dist`, or `coverage` directories are tracked in Git.

---

## 13. Findings and Severity

| ID | Severity | File Path | Exact Issue & Why It Matters | Reproduction Evidence | Correction & Status | Regression Test |
| --- | --- | --- | --- | --- | --- | --- |
| `AUD-01` | **CRITICAL** | `backend/src/events/events.service.ts`, `backend/src/events/events.repository.ts` | `EventsService.update` read event seats outside a transaction and wrote `availableSeats` back unconditionally, risking lost-update overselling during concurrent bookings. | Code inspection of lines 87–135; simultaneous `PUT /events/:id` and `POST /events/:id/book`. | **Fixed**: Added `EventsRepository.updateTransactional` using `SELECT ... FOR UPDATE` inside `$transaction` and only mutating seats when `dto.totalSeats` is supplied. | Added concurrent edit + booking test in `backend/test/bookings.e2e-spec.ts`. |
| `AUD-09` | **CRITICAL** | `backend/tsconfig.build.json` | `"incremental": true` combined with `deleteOutDir: true` caused `nest build` to omit unchanged `users.module.js`, crashing `node dist/main`. | Reproduced directly: `Error: Cannot find module '../users/users.module'` on `node dist/main`. | **Fixed**: Set `"incremental": false` in `backend/tsconfig.build.json`; verified clean `nest build` and `node dist/main` startup. | Verified in live production server startup & browser test. |
| `AUD-02` | **HIGH** | `backend/src/bookings/bookings.repository.ts` | `Idempotency-Key` checked `eventId` mismatch but ignored `tickets` mismatch, returning stale booking counts on changed payloads; no key length cap. | Code inspection of `createTransactionalBooking` lines 60–79. | **Fixed**: Reject `idempotencyKey.length > 128` (`400`) and `existing.tickets !== tickets` (`409 Conflict`). | Added mismatch test in `backend/test/bookings.e2e-spec.ts`. |
| `AUD-03` | **HIGH** | `backend/src/bookings/dto/create-booking.dto.ts`, `backend/src/events/dto/*.dto.ts` | Integer and decimal DTO fields lacked `@Max()`, causing `INT4`/`DECIMAL(10,2)` overflows (`500` error) for huge inputs like `3000000000`. | Code inspection of DTOs lacking `@Max` bounds. | **Fixed**: Added `@Max(1000000)` on integer counts and `@Max(99999999.99)` on monetary fields. | Added `tickets: 3000000000` (`400`) test in `backend/test/bookings.e2e-spec.ts`. |
| `AUD-04` | **HIGH** | `backend/src/config/env.validation.ts` | `FRONTEND_URL` defaulted to `'http://localhost:5173'`, allowing silent misconfigured production boot and violating the no-hardcoded-localhost rule. | Static scan hit at line 42. | **Fixed**: Required `FRONTEND_URL!: string` without a hardcoded fallback. | Verified `localhost` static scan returns `0` matches. |
| `AUD-05` | **MEDIUM** | `backend/src/events/events.service.ts`, `backend/src/events/events.repository.ts`, `frontend/src/pages/HomePage.tsx` | `delete` counted bookings outside a transaction; inverted `minPrice > maxPrice` or `dateFrom > dateTo` was not validated as a bad range. | Code inspection & inverted search query check. | **Fixed**: Added `deleteTransactional` (`FOR UPDATE`), backend `400` validation for inverted ranges, and frontend inline alert preventing bad requests. | Added API tests (`events.e2e-spec.ts`) & UI test (`events.test.tsx`). |
| `AUD-06` | **MEDIUM** | `frontend/src/app/App.tsx`, `frontend/src/services/api/client.ts`, `frontend/src/hooks/useBookings.ts`, `frontend/src/utils/format.ts`, `frontend/src/app/providers.tsx` | Missing React `ErrorBoundary`, stale UI auth state on `401`, missing seat refresh on booking timeout, missing `<img>` fallback, and top-right toast overlapping navbar user pill. | Code inspection & live browser observation. | **Fixed**: Added `ErrorBoundary`, `401` unauthorized callback, timeout event invalidation, `handleEventImageError`, and `bottom-right` Toaster. | Verified in Vitest (`13/13`), `tsc -b`, and live browser run. |
| `AUD-07` | **MEDIUM** | `backend/src/auth/auth.controller.ts`, `frontend/src/context/*`, `frontend/.gitignore`, `frontend/index.html` | `ThrottlerGuard` throttled `GET /auth/me`; `AuthContext` caused 1 ESLint warning; `frontend/.gitignore` had 2 `#` comments; `favicon.svg` was unlinked Vite default. | Static scan & `npm run lint` output. | **Fixed**: Added `@SkipThrottle()` to `me()`, split `useAuth` & `auth-context`, cleaned `.gitignore`, replaced & linked StagePass `favicon.svg`. | Verified `0` ESLint warnings and `0` comment scan matches. |
| `AUD-08` | **LOW** | `backend/package.json`, `frontend/package.json` | `npm audit --omit=dev` reports `8` transitive backend advisories (`prisma` CLI / `bcrypt` build-time `tar`) and `1` frontend advisory (`zod <4.6.6`); unit coverage (`3.2%`) is concentrated in `test:e2e`. | `npm audit --omit=dev` and `jest --coverage`. | **Documented**: Runtime risk is minimal (install-time `tar` and browser-side `zod`); upgrading `zod` to v4 is a major breaking change intentionally deferred. | Documented transparently in `docs/test-report.md` and audit report. |

---

## 14. Final Submission Verdict

**VERDICT: READY FOR SUBMISSION**

With `AUD-01` (transactional event update lock), `AUD-09` (non-incremental NestJS production build), and all confirmed HIGH/MEDIUM findings resolved and verified via regression tests, static scans (`0` comments, `0` `console.log`, `0` hardcoded localhost URLs), clean builds, and live browser testing, StagePass meets production-grade engineering standards for the Incubyte TDD Kata assessment.
