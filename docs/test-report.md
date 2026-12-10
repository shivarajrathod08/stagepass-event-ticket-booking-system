# StagePass — Test Execution & Verification Report

## Summary

| Suite | Runner | Scope | Result | Observed Count |
| --- | --- | --- | --- | --- |
| Backend Unit Tests | Jest `29.7.0` | `RolesGuard` RBAC enforcement (`src/common/guards/roles.guard.spec.ts`) | Passed | 1 suite, 3 tests |
| Backend E2E & Concurrency Tests | Jest `29.7.0` + Supertest `7.3.2` | Real PostgreSQL `event_booking_test` DB across auth, events, search, booking, concurrency, and cancellation | Passed | 3 suites, 22 tests |
| Frontend Interaction Tests | Vitest `3.2.7` + React Testing Library `16.3.3` | Registration/login validation, discovery loading/empty/error/filter, booking validation/confirmation/failures, My Bookings cancellation, admin route protection & forms | Passed | 4 files, 12 tests |
| Live Browser Integration Walkthrough | Chromium webview (`http://localhost:5173` + `http://localhost:3000`) | Full end-to-end journey against PostgreSQL `event_booking_dev` + mobile (`390x844`) responsive check | Passed | 5 verified flows |
| Backend Production Build & Lint | Nest CLI `11.0.24` + ESLint `9.39.5` | Strict TypeScript compilation (`dist/main.js`) and linting | Passed | 0 errors, 0 warnings |
| Frontend Production Build & Lint | `tsc -b` + Vite `6.4.6` + ESLint `9.39.5` | Strict TypeScript check, production bundle, and linting | Passed | 0 errors, 1 Fast Refresh warning (`AuthContext.tsx`) |

---

## 1. Backend Unit Tests (`npm run test:cov`)

- **Command**: `npm run test:cov` (in `backend/`)
- **Outcome**: `1 passed`, `3 passed` (`src/common/guards/roles.guard.spec.ts`)
  - Allows access when no `@Roles()` metadata is required.
  - Allows access when user has `ADMIN` role.
  - Throws `ForbiddenException` when `USER` accesses an `ADMIN`-only route.
- **Unit Coverage Note**: Jest unit coverage reported `3.2%` statements across `src/` because the repository prioritizes real PostgreSQL integration and concurrency tests (`test:e2e`) over mocked database unit tests.

## 2. Backend Integration & Concurrency Tests (`npm run test:e2e`)

- **Command**: `npm run test:e2e` (in `backend/`, targeting PostgreSQL database `event_booking_test`)
- **Outcome**: `3 passed`, `22 passed` (`21.368 s`)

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
- `GET /api/events/search` filters accurately by `name`, `venue`, `category`, `dateFrom`/`dateTo`, `minPrice`/`maxPrice`, and combined criteria.
- `POST /api/events/:id/add-seats` enforces `ADMIN` role (`403` for non-admin), rejects negative/decimal seats (`400`), and increments both `totalSeats` and `availableSeats`.

### `test/bookings.e2e-spec.ts` (6 tests)
- Single and multi-ticket bookings compute exact decimal totals (`49.99 * 3 = 149.97` via `Prisma.Decimal`) and deduct `availableSeats`.
- Rejects unauthenticated booking (`401`), zero/negative/decimal/missing quantities (`400`), booking beyond available seats (`409`), sold-out events (`409`), past events (`400`), and unknown events (`404`), leaving seat counts unchanged.
- Preserves historical `ticketPriceAtBooking` and `totalPrice` even after an admin updates the event's ticket price; blocks deleting an event that has booking history (`409 Conflict`).
- Isolates `GET /api/bookings/me` per user and enforces `Idempotency-Key` deduplication without double-charging seats.
- **Concurrency Safety**:
  - 10 simultaneous `Promise.all` booking requests for 1 ticket each on an event with 3 seats left -> exactly `3` succeed (`201`), `7` fail (`409 Conflict`), `availableSeats === 0`, and `3` confirmed bookings recorded.
  - 2 simultaneous `Promise.all` booking requests for 2 tickets each on an event with 3 seats left -> `1` succeeds (`201`), `1` fails (`409 Conflict`), leaving `availableSeats === 1`.
- **Cancellation Safety**:
  - Rejects cancellation by another user (`403 Forbidden`), unknown booking (`404 Not Found`), and cancellation after event start (`400 Bad Request`).
  - 5 simultaneous `Promise.all` cancellation requests for the same booking -> `1` succeeds (`200`), `4` fail (`409 Conflict`), seats are restored exactly once, and cancelled booking history remains visible in `GET /api/bookings/me`.

## 3. Frontend Interaction Tests (`npm test`)

- **Command**: `npm test` (in `frontend/`, Vitest + React Testing Library + `user-event` with `fetch` mocked at the HTTP boundary)
- **Outcome**: `4 passed`, `12 passed` (`14.65 s`)
  - `src/test/auth.test.tsx` (2 tests): registration validation + password match + submit; login validation + 401 server error display.
  - `src/test/events.test.tsx` (4 tests): initial loading skeleton; empty state + reset filters; API 503 error banner + retry recovery; category pill & search query requests.
  - `src/test/bookings.test.tsx` (4 tests): quantity validation + booking confirmation banner; booking 409 error alert; sold-out & past event disabled buttons; My Bookings loading skeleton, empty state, cancellation modal confirmation, and double-cancel error handling.
  - `src/test/admin.test.tsx` (2 tests): non-admin route protection alert; Create Event form validation & submission + Add Seats modal submission.

## 4. Live Browser End-to-End Verification

Executed against the built production servers (`node dist/main` on port `3000` + `vite preview` on port `5173`) connected to PostgreSQL `event_booking_dev`:
1. **Discovery & Filtering**: Verified 7 upcoming seeded events rendered with 16:9 banners, filtered to 3 concerts with `Concerts`, and restored all 7 with `Clear Filters` (`0` console errors, `0` HTTP 4xx/5xx errors).
2. **Registration & Booking**: Registered `Rohan Kulkarni`, booked 2 tickets for `Midnight Echoes World Tour` (`$178.00`), verified confirmation reference `SP-1269D7C5`, and observed remaining seats decrement from `42` to `40`.
3. **My Bookings & Cancellation**: Verified booking in `Upcoming (1)`, cancelled via confirmation modal, verified tab shift to `Cancelled`, and confirmed `Midnight Echoes World Tour` restored to `42 seats left`.
4. **Admin Inventory CRUD**: Signed in as `StagePass Admin`, created `EVT-8888` (`Lisbon Systems Expo`), edited its title, added `50` seats (`150` -> `200`), and deleted the unbooked test event cleanly.
5. **Mobile Responsiveness**: Verified `390x844` viewport layout stacks cleanly with hamburger navigation and zero horizontal overflow.

## 5. Known Limitations & Test Scope

- Frontend Vitest tests stub `globalThis.fetch` to isolate UI state machines and form validation; live end-to-end integration against PostgreSQL was verified separately via backend Supertest suites and the Chromium browser walkthrough.
- Live remote hosting (Render / Vercel) was not deployed in this environment because external hosting credentials were not provided; production builds and deployment manifests (`backend/render.yaml`, `frontend/vercel.json`) were verified locally.
