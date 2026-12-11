# StagePass — Test Execution & Verification Report

## Summary

| Suite | Runner | Scope | Result | Observed Count |
| --- | --- | --- | --- | --- |
| Backend Unit Tests | Jest `29.7.0` | `RolesGuard` RBAC (`roles.guard.spec.ts`) & Express `trust proxy` / rate limiting / CORS (`app.setup.spec.ts`) | Passed | 2 suites, 5 tests |
| Backend E2E & Concurrency Tests | Jest `29.7.0` + Supertest `7.3.2` | Real PostgreSQL `event_booking_test` DB across auth, events, search, booking, concurrency, idempotency, and cancellation | Passed | 3 suites, 22 tests |
| Frontend Interaction Tests | Vitest `3.2.7` + React Testing Library `16.3.3` | Registration/login validation, discovery loading/empty/error/filter/negative-price/range-validation, booking validation/confirmation/failures, My Bookings cancellation, admin route protection & form bounds | Passed | 4 files, 15 tests |
| Live Browser Integration Walkthrough | Chromium webview (`http://localhost:5173` + `http://localhost:3000`) | End-to-end journeys against PostgreSQL `event_booking_dev` + mobile (`390x844`) responsive check | Passed | Verified pre- and post-audit |
| Backend Production Build & Lint | Nest CLI `11.0.24` + ESLint `9.39.5` | Strict TypeScript compilation (`dist/main.js`, non-incremental) and linting | Passed | 0 errors, 0 warnings |
| Frontend Production Build & Lint | `tsc -b` + Vite `6.4.6` + ESLint `9.39.5` | Strict TypeScript check, production bundle, and linting | Passed | 0 errors, 0 warnings |

---

## 1. Backend Unit Tests (`npm test`)

- **Command**: `npm test` (in `backend/`)
- **Outcome**: `2 passed`, `5 passed`
  - `src/common/guards/roles.guard.spec.ts` (3 tests):
    - Allows access when no `@Roles()` metadata is required.
    - Allows access when user has `ADMIN` role.
    - Throws `ForbiddenException` when `USER` accesses an `ADMIN`-only route.
  - `src/app.setup.spec.ts` (2 tests):
    - Configures Express `trust proxy = 1` so `ThrottlerGuard` isolates rate limits per `X-Forwarded-For` client IP behind a reverse proxy.
    - Normalizes trailing slashes and filters empty entries in `FRONTEND_URL` CORS origins while blocking untrusted origins.
- **Unit Coverage Note**: Earlier `jest --coverage` unit coverage reported `3.2%` statements across `src/` because persistence, transaction locking, and business rules are tested end-to-end against real PostgreSQL in `test:e2e`.

## 2. Backend Integration & Concurrency Tests (`npm run test:e2e`)

- **Command**: `npm run test:e2e` (in `backend/`, targeting PostgreSQL database `event_booking_test`)
- **Outcome**: `3 passed`, `22 passed` (`12.731 s`)

### `test/auth.e2e-spec.ts` (9 tests)
- `GET /api/health` returns `{ status: 'ok', database: 'connected' }`.
- `POST /api/auth/register` creates a `USER` account and ignores client-supplied `role: 'ADMIN'`.
- `POST /api/auth/register` rejects duplicate emails (case-insensitive) with `409 Conflict`.
- `POST /api/auth/register` rejects invalid emails with `400 Bad Request`.
- `POST /api/auth/register` rejects weak passwords with `400 Bad Request`.
- `POST /api/auth/login` authenticates valid credentials and issues a JWT.
- `POST /api/auth/login` rejects invalid credentials with `401 Unauthorized`.
- `GET /api/auth/me` rejects missing, malformed, and expired tokens with `401 Unauthorized`.
- `GET /api/auth/me` returns authenticated `ADMIN` profile when signed in as admin.

### `test/events.e2e-spec.ts` (7 tests)
- `POST /api/events` creates events for `ADMIN` and rejects `USER` with `403 Forbidden`.
- `POST /api/events` rejects duplicate `eventCode` with `409 Conflict`.
- `PUT /api/events/:id` updates event details, rejects duplicate codes (`409`), and returns `404` for unknown IDs.
- `DELETE /api/events/:id` deletes unbooked events and returns `404` for unknown IDs.
- `GET /api/events` lists upcoming events paginated and sorted, excluding past events.
- `GET /api/events/search` filters accurately by `name`, `venue`, `category`, `dateFrom`/`dateTo`, `minPrice`/`maxPrice`, and combined criteria; rejects inverted price/date ranges (`400`) and invalid UUIDs (`400`).
- `POST /api/events/:id/add-seats` enforces `ADMIN` role (`403` for non-admin), rejects negative/decimal seats (`400`), and increments both `totalSeats` and `availableSeats`.

### `test/bookings.e2e-spec.ts` (6 tests)
- Single and multi-ticket bookings compute exact decimal totals (`49.99 * 3 = 149.97` via `Prisma.Decimal`) and deduct `availableSeats`.
- Rejects unauthenticated booking (`401`), zero/negative/decimal/missing/oversized (`3000000000`) quantities (`400`), booking beyond available seats (`409`), sold-out events (`409`), past events (`400`), and unknown events (`404`), leaving seat counts unchanged.
- Preserves historical `ticketPriceAtBooking` and `totalPrice` even after an admin updates the event's ticket price; blocks deleting an event that has booking history (`409 Conflict`).
- Isolates `GET /api/bookings/me` per user, enforces `Idempotency-Key` deduplication on identical requests, and rejects reusing an `Idempotency-Key` with a different ticket quantity (`409 Conflict`).
- **Concurrency Safety**:
  - 10 simultaneous `Promise.all` booking requests for 1 ticket each on an event with 3 seats left -> exactly `3` succeed (`201`), `7` fail (`409 Conflict`), `availableSeats === 0`, and `3` confirmed bookings recorded.
  - 2 simultaneous `Promise.all` booking requests for 2 tickets each on an event with 3 seats left -> `1` succeeds (`201`), `1` fails (`409 Conflict`), leaving `availableSeats === 1`.
  - 2 simultaneous `Promise.all` booking requests for 2 tickets each on an event with 10 total seats and 2 remaining seats -> `1` succeeds (`201`), `1` fails (`409 Conflict`), leaving `availableSeats === 0`.
  - Concurrent `PUT /api/events/:id` admin update and `POST /api/events/:id/book` -> both succeed (`200` / `201`) and `availableSeats` accurately reflects the booked deduction without lost updates.
- **Cancellation Safety**:
  - Rejects cancellation by another user (`403 Forbidden`), unknown booking (`404 Not Found`), and cancellation after event start (`400 Bad Request`).
  - 5 simultaneous `Promise.all` cancellation requests for the same booking -> `1` succeeds (`200`), `4` fail (`409 Conflict`), seats are restored exactly once, and cancelled booking history remains visible in `GET /api/bookings/me`.

## 3. Frontend Interaction Tests (`npm test`)

- **Command**: `npm test` (in `frontend/`, Vitest + React Testing Library + `user-event` with `fetch` mocked at the HTTP boundary)
- **Outcome**: `4 passed`, `15 passed`
  - `src/test/auth.test.tsx` (2 tests): registration validation + password match + submit; login validation + 401 server error display.
  - `src/test/events.test.tsx` (6 tests): initial loading skeleton; empty state + reset filters; API 503 error banner + retry recovery; category pill & search query requests; inline inverted price range validation alert; inline negative search price validation without calling `/api/events/search`.
  - `src/test/bookings.test.tsx` (4 tests): quantity validation + booking confirmation banner; booking 409 error alert; sold-out & past event disabled buttons; My Bookings loading skeleton, empty state, cancellation modal confirmation, and double-cancel error handling.
  - `src/test/admin.test.tsx` (3 tests): non-admin route protection alert; Create Event form validation & submission + Add Seats modal submission; invalid `eventDate` string rejection plus `ticketPrice > 99999999.99`, `totalSeats > 1000000`, and `addSeats > 1000000` upper-bound validation.

## 4. Live Browser End-to-End Verification

Executed against the built production servers (`node dist/main` on port `3000` + `vite preview` on port `5173`) connected to PostgreSQL `event_booking_dev`:
1. **Discovery & Filtering**: Verified 7 upcoming seeded events rendered with 16:9 banners, filtered to 3 concerts with `Concerts`, verified inline range error (`Min Price = 200`, `Max Price = 50`), and restored all 7 with `Clear Filters` (`0` console errors, `0` HTTP 4xx/5xx errors).
2. **Registration, Sign-In & Booking**: Registered new users and signed in as `aarav.mehta@stagepass.local`, booked tickets (`Midnight Echoes World Tour` and `CloudScale Summit 2027`), verified `#SP-...` confirmation banners and live seat decrements.
3. **My Bookings & Cancellation**: Verified bookings in `Upcoming`, cancelled via confirmation modal, verified tab shift to `Cancelled`, and confirmed seats restored on `/` (`42` / `118`).
4. **Admin Inventory CRUD**: Signed in as `StagePass Admin`, created `EVT-8888`, edited its title, added `50` seats, and deleted the unbooked test event cleanly.
5. **Mobile Responsiveness**: Verified `390x844` viewport layout stacks cleanly with hamburger navigation and zero horizontal overflow.

## 5. Known Limitations & Test Scope

- Frontend Vitest tests stub `globalThis.fetch` to isolate UI state machines and form validation; live end-to-end integration against PostgreSQL was verified separately via backend Supertest suites and the Chromium browser walkthroughs.
- Live remote hosting (Render / Vercel) was not deployed in this environment because external hosting credentials were not provided; production builds and deployment manifests (`backend/render.yaml`, `frontend/vercel.json`) were verified locally.
