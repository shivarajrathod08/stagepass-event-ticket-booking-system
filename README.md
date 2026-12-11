# StagePass — Event Ticket Booking System

StagePass is a full-stack Event Discovery and Ticket Booking platform built for the Incubyte TDD Kata assessment. It combines a concurrency-safe NestJS + Prisma + PostgreSQL API with a responsive React + TypeScript + Tailwind CSS frontend designed in Google Stitch.

**Live Demo:** [https://stagepass-frontend-beta.vercel.app/](https://stagepass-frontend-beta.vercel.app/)

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Architecture Overview](#architecture-overview)
- [Tech Stack & Trade-offs](#tech-stack--trade-offs)
- [Database Design](#database-design)
- [API Endpoints](#api-endpoints)
- [Local Setup Instructions](#local-setup-instructions)
- [Demo / Test Credentials](#demo--test-credentials)
- [Reviewer Access – Admin Portal](#reviewer-access--admin-portal)
- [Screenshots](#screenshots)
- [Testing](#testing)
- [Deployment](#deployment)
- [My AI Usage](#my-ai-usage)
- [Future Improvements](#future-improvements)

---

## Project Overview

Event ticketing systems fail when concurrent buyers race for the final remaining seats, when prices drift after ticket price changes, or when cancellations corrupt seat inventory. StagePass solves these problems with:

- **PostgreSQL Row-Level Locking (`SELECT ... FOR UPDATE`) & Atomic Updates**: Prevents overselling and double-restoration during concurrent bookings and cancellations.
- **Exact Decimal Monetary Arithmetic (`DECIMAL(10, 2)` + `Prisma.Decimal`)**: Snapshots ticket prices at booking time so historical booking totals never mutate if an administrator updates an event's price later.
- **Strict Role-Based Access Control (RBAC)**: Independently verifies JWTs and user roles on the backend, ignoring any client-supplied role fields.
- **Resilient Frontend State Handling**: Handles cold-start latency, loading skeletons, empty states, validation errors, duplicate-submission prevention, and `Idempotency-Key` protection on ticket checkout.

---

## Features

### Public & Authenticated User Features
- **Event Discovery**: Paginated upcoming events sorted chronologically, excluding past events.
- **Multi-Criteria Search & Filtering**: Filter by event name, venue, event code, category (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`), date range, and min/max ticket price.
- **Event Details & Ticket Checkout**: Live seat availability progress bar, quantity validation, itemized total preview, disabled checkout states for sold-out, past, or unauthenticated sessions, and instant booking reference confirmation (`#SP-...`).
- **My Bookings**: Categorized tabs (`Upcoming`, `Past`, `Cancelled`), historical price preservation, and a two-step cancellation confirmation modal that atomically restores seats.
- **Authentication**: Account registration with password strength rules and confirmation, plus JWT login.

### Administrator Features
- **Protected Admin Portal**: Accessible only to authenticated `ADMIN` accounts (enforced on both backend guards and frontend routes).
- **Event Inventory Management**: Create events with unique event codes, edit metadata or adjust total capacity safely, release additional seats (`POST /api/events/:id/add-seats`), and delete unbooked events while blocking deletion of events that have booking history.

---

## Architecture Overview

### System Architecture

```mermaid
flowchart LR
    Browser["React SPA (Vite + Tailwind + TanStack Query)"] -->|HTTPS + Bearer JWT + Idempotency-Key| API["NestJS REST API (/api)"]
    API --> Guards["Helmet + CORS + Throttler + JwtAuthGuard + RolesGuard"]
    Guards --> Controllers["Controllers (Auth, Events, Bookings, Health)"]
    Controllers --> Services["Services (Business Rules & Decimal Math)"]
    Services --> Repos["Repositories (Prisma + Row-Level Locks)"]
    Repos --> PG[("PostgreSQL 18 (ACID + CHECK Constraints)")]
```

### Frontend Architecture
- `src/app/`: Application root, TanStack Query client configuration, providers, and React Router routes.
- `src/pages/`: Route-level pages (`HomePage`, `EventDetailsPage`, `LoginPage`, `RegisterPage`, `MyBookingsPage`, `AdminDashboardPage`, `CreateEventPage`, `EditEventPage`).
- `src/components/`: Reusable UI modules (`layout/`, `common/` including `ErrorBoundary`, `events/`, `bookings/`, `forms/`).
- `src/hooks/`: Custom hooks (`useAuth`, `useEvents`, `useBookings`) encapsulating TanStack Query caching, invalidation, and non-retrying idempotent mutations.
- `src/services/api/`: Typed HTTP client with `AbortController` request timeouts (`55s` for free-tier cold-start resilience), `401` unauthorized session cleanup, and standardized API error parsing.
- `src/schemas/` & `src/types/`: Zod validation schemas and TypeScript contracts.
- `src/context/`: `AuthContext` and `auth-context` managing JWT lifecycle and `/api/auth/me` session verification.

### Backend Architecture
- **Controllers**: Handle HTTP routing, DTO binding, guards, and status codes (`AuthController`, `EventsController`, `EventBookingController`, `BookingsController`, `HealthController`).
- **Services**: Implement domain rules, duplicate checks, seat adjustment validation, and response mapping.
- **Repositories**: Isolate Prisma queries and raw PostgreSQL locking statements (`UsersRepository`, `EventsRepository`, `BookingsRepository`).
- **Cross-Cutting Layers**: Startup environment validation (`validateEnvironment`), `GlobalHttpExceptionFilter` for standardized error JSON without stack trace leaks, `JwtStrategy`, and `RolesGuard`.

### Booking Transaction & Concurrency Flow

```mermaid
sequenceDiagram
    participant Client
    participant API as BookingsRepository ($transaction)
    participant DB as PostgreSQL (events & bookings)

    Client->>API: POST /api/events/:id/book (tickets, Idempotency-Key)
    API->>DB: BEGIN TRANSACTION
    API->>DB: SELECT ... FROM events WHERE id = :id FOR UPDATE
    DB-->>API: Locked event row (available_seats, ticket_price, event_date)
    API->>DB: Check (userId, idempotencyKey) in bookings
    alt Duplicate Idempotency-Key
        DB-->>API: Existing booking
        API-->>Client: 201 Created (existing booking, no double deduction)
    else Past event or insufficient seats
        API->>DB: ROLLBACK
        API-->>Client: 400 Bad Request / 409 Conflict
    else Valid & seats available
        API->>DB: UPDATE events SET available_seats = available_seats - tickets WHERE id = :id AND available_seats >= tickets
        API->>DB: INSERT INTO bookings (ticketPriceAtBooking, totalPrice = price * tickets, CONFIRMED)
        API->>DB: COMMIT
        API-->>Client: 201 Created (BookingResponse)
    end
```

### Cancellation Transaction Flow

```mermaid
sequenceDiagram
    participant Client
    participant API as BookingsRepository ($transaction)
    participant DB as PostgreSQL (bookings & events)

    Client->>API: POST /api/bookings/:id/cancel
    API->>DB: BEGIN TRANSACTION
    API->>DB: SELECT ... FROM bookings WHERE id = :id FOR UPDATE
    alt Not found / Wrong owner / Already CANCELLED
        API->>DB: ROLLBACK
        API-->>Client: 404 / 403 / 409
    else Owner & CONFIRMED
        API->>DB: SELECT event_date FROM events WHERE id = :eventId FOR UPDATE
        alt Event already started
            API->>DB: ROLLBACK
            API-->>Client: 400 Bad Request
        else Upcoming event
            API->>DB: UPDATE bookings SET status = 'CANCELLED' WHERE id = :id AND status = 'CONFIRMED'
            API->>DB: UPDATE events SET available_seats = available_seats + tickets
            API->>DB: COMMIT
            API-->>Client: 200 OK (Cancelled BookingResponse)
        end
    end
```

---

## Tech Stack & Trade-offs

| Layer | Technology (Installed Version) | Rationale & Trade-offs |
| --- | --- | --- |
| Backend Framework | NestJS `11.2.12`, TypeScript `5.9.3` | Enforces dependency injection, DTO pipes, guards, and modular separation; slightly more boilerplate than Express, traded for maintainability and testability. |
| ORM & Database | Prisma `6.19.3`, PostgreSQL `18.6` | Provides type-safe queries, reproducible SQL migrations, and `$transaction` + `$queryRaw` for `SELECT ... FOR UPDATE`; raw SQL locks are isolated in repositories so Prisma remains ergonomic elsewhere. |
| Validation & Security | `class-validator@0.14.4`, `class-transformer@0.5.1`, `bcrypt@5.1.1`, `@nestjs/jwt@11.0.2`, `helmet@8.3.1`, `@nestjs/throttler@6.8.0` | Declarative request validation, strong password hashing, security headers, and rate-limited auth endpoints. |
| Frontend | React `19.3.1`, Vite `6.4.6`, Tailwind CSS `3.4.19`, React Router `7.18.7`, TanStack Query `5.108.7`, React Hook Form `7.93.0`, Zod `3.25.76`, Sonner `2.0.8`, Lucide React `0.475.0` | Fast build pipeline, server-state caching/invalidation, and type-safe form schemas aligned with Stitch design tokens. |
| Testing | Jest `29.7.0`, Supertest `7.3.2`, Vitest `3.2.7`, React Testing Library `16.3.3` | Real PostgreSQL integration/concurrency testing on the backend and fast user-event DOM testing on the frontend. |

### Authentication Token Trade-off
StagePass issues signed JWTs returned in the auth response and attached via `Authorization: Bearer <token>` (stored in `localStorage` on the frontend and verified via `GET /api/auth/me`). This avoids cross-site third-party cookie restrictions across separate Vercel (frontend) and Render (backend) domains, at the trade-off that XSS protection relies on strict React escaping, Helmet CSP/security headers, and zero unsafe HTML injection. If hosted under a single top-level domain via a reverse proxy, moving the token to an `HttpOnly; Secure; SameSite=Lax` cookie requires changes only in `JwtStrategy`, `AuthController`, and `client.ts`.

---

## Database Design

Prisma schema: [backend/prisma/schema.prisma](backend/prisma/schema.prisma)  
Initial migration (including `CHECK` constraints): [backend/prisma/migrations/20261210160031_init/migration.sql](backend/prisma/migrations/20261210160031_init/migration.sql)

### Models & Constraints
- **`User` (`users`)**: `id` (UUID PK), `name`, `email` (`UNIQUE`), `passwordHash`, `role` (`USER | ADMIN`, default `USER`), `createdAt`, `updatedAt`.
- **`Event` (`events`)**: `id` (UUID PK), `eventCode` (`UNIQUE`), `name`, `venue`, `category` (`CONCERT | CONFERENCE | SPORTS | THEATRE`), `description`, `eventDate`, `ticketPrice` (`DECIMAL(10, 2)`), `totalSeats`, `availableSeats`, `imageUrl`, `createdAt`, `updatedAt`.
  - Indexes on `eventDate`, `category`, `name`, `venue`.
  - PostgreSQL `CHECK` constraints: `ticket_price >= 0`, `total_seats > 0`, `available_seats >= 0 AND available_seats <= total_seats`.
- **`Booking` (`bookings`)**: `id` (UUID PK), `bookingReference` (`UNIQUE`), `userId` (FK -> `users.id`, `ON DELETE RESTRICT`), `eventId` (FK -> `events.id`, `ON DELETE RESTRICT`), `tickets`, `ticketPriceAtBooking` (`DECIMAL(10, 2)`), `totalPrice` (`DECIMAL(10, 2)`), `status` (`CONFIRMED | CANCELLED`), `idempotencyKey`, `bookedAt`, `updatedAt`.
  - Unique composite index on `(userId, idempotencyKey)` and indexes on `(userId, bookedAt)` and `(eventId, status)`.
  - PostgreSQL `CHECK` constraints: `tickets > 0`, `ticket_price_at_booking >= 0`, `total_price >= 0`.

---

## API Endpoints

All endpoints are prefixed with `/api`. Error responses follow:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "The requested ticket quantity is invalid.",
  "error": "Bad Request",
  "timestamp": "2026-12-10T16:00:00.000Z",
  "path": "/api/events/123/book"
}
```

| Endpoint | Method | Auth | Role | Description / Example Payload |
| --- | --- | --- | --- | --- |
| `/api/health` | `GET` | Public | Any | Checks API and PostgreSQL connectivity |
| `/api/auth/register` | `POST` | Public | Any | `{ "name": "Aarav Mehta", "email": "aarav@example.com", "password": "StrongPassword1!" }` |
| `/api/auth/login` | `POST` | Public | Any | `{ "email": "aarav@example.com", "password": "StrongPassword1!" }` |
| `/api/auth/me` | `GET` | Bearer JWT | Any | Returns authenticated user profile |
| `/api/events` | `GET` | Public | Any | Upcoming paginated events (`?page=1&limit=9&sortBy=eventDate&sortOrder=asc`) |
| `/api/events/search` | `GET` | Public | Any | Filter upcoming events (`?q=...&name=...&venue=...&category=CONCERT&dateFrom=...&dateTo=...&minPrice=50&maxPrice=200`) |
| `/api/events/admin/all` | `GET` | Bearer JWT | `ADMIN` | All events including past events for admin inventory management |
| `/api/events/:id` | `GET` | Public | Any | Fetch single event details |
| `/api/events` | `POST` | Bearer JWT | `ADMIN` | Create event (`eventCode`, `name`, `venue`, `category`, `description`, `eventDate`, `ticketPrice`, `totalSeats`, `imageUrl`) |
| `/api/events/:id` | `PUT` | Bearer JWT | `ADMIN` | Update event details or capacity safely |
| `/api/events/:id` | `DELETE` | Bearer JWT | `ADMIN` | Delete event if it has no booking history (`409` if bookings exist) |
| `/api/events/:id/add-seats` | `POST` | Bearer JWT | `ADMIN` | `{ "seats": 50 }` |
| `/api/events/:id/book` | `POST` | Bearer JWT | `USER`/`ADMIN` | `{ "tickets": 2 }` (supports optional `Idempotency-Key` header) |
| `/api/bookings/me` | `GET` | Bearer JWT | `USER`/`ADMIN` | Lists bookings belonging to the authenticated user |
| `/api/bookings/:id/cancel` | `POST` | Bearer JWT | Owner | Cancels confirmed upcoming booking and restores seats transactionally |

---

## Local Setup Instructions

### Prerequisites
- Node.js `>= 22` (verified on `v24.13.0`) and npm (`11.6.2`)
- PostgreSQL (`>= 14`, verified on PostgreSQL `18.6`) running locally

### 1. Clone and Create Databases
```bash
git clone https://github.com/shivarajrathod08/stagepass-event-ticket-booking-system.git
cd stagepass-event-ticket-booking-system
```

Create development and test PostgreSQL databases:
```sql
CREATE DATABASE event_booking_dev;
CREATE DATABASE event_booking_test;
```

### 2. Configure Environment Variables
Copy the example environment files and populate local credentials:
```bash
cp backend/.env.example backend/.env
cp backend/.env.example backend/.env.test
cp frontend/.env.example frontend/.env
```
Update `backend/.env` with your local PostgreSQL connection string, a `JWT_SECRET` of at least 16 characters, and `DEV_ADMIN_PASSWORD` (defaults to `ChangeMeAdmin123!` in `backend/.env.example`). Update `backend/.env.test` so `DATABASE_URL` points to `event_booking_test` and `NODE_ENV=test`.

### 3. Install Dependencies, Migrate, and Seed
```bash
cd backend
npm install
npx prisma migrate deploy
npx prisma generate
npm run prisma:seed
```

Apply migrations to the test database as well (substituting your local PostgreSQL credentials if different):
```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/event_booking_test?schema=public" npx prisma migrate deploy
```

Install frontend dependencies:
```bash
cd ../frontend
npm install
```

### 4. Start Backend and Frontend
In terminal 1 (`backend/`):
```bash
npm run start:dev
```
In terminal 2 (`frontend/`):
```bash
npm run dev
```
The frontend runs at `http://localhost:5173` and connects to the API at `http://localhost:3000/api`.

---

## Demo / Test Credentials

The following **demonstration accounts** are intended strictly for **local and non-production evaluation** (`NODE_ENV !== 'production'`). They are automatically created by [backend/prisma/seed.ts](backend/prisma/seed.ts) using development configuration values from `backend/.env`:

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| `ADMIN` | `admin@stagepass.local` | `ChangeMeAdmin123!` (from `backend/.env.example` `DEV_ADMIN_PASSWORD`) | Demonstration administrator account for managing events and seat capacity; uses the `DEV_ADMIN_PASSWORD` value set in `backend/.env` (`ChangeMeAdmin123!` by default) |
| `USER` | `aarav.mehta@stagepass.local` | `StagePassUser!2026` | Demonstration standard customer account for discovering events, booking tickets, and managing bookings |

### Evaluator Login Instructions
1. Start the backend (`npm run start:dev` in `backend/`) and frontend (`npm run dev` in `frontend/`), then open `http://localhost:5173`.
2. Click **Sign In** in the top navigation bar (or visit `/login`).
3. Sign in with the **`USER`** account (`aarav.mehta@stagepass.local` / `StagePassUser!2026`) to test event checkout and **My Bookings** cancellations, or sign in with the **`ADMIN`** account (`admin@stagepass.local` / `ChangeMeAdmin123!`, or your custom `DEV_ADMIN_PASSWORD` in `backend/.env`) to open the **Admin Portal** (`/admin`).
4. You can also create a fresh `USER` account anytime via **Create Account** (`/register`).

Never use these demonstration credentials in production deployments.

---

## Reviewer Access – Admin Portal

Reviewers evaluating the live deployment can access the **Admin Portal** through the StagePass frontend:

1. Open the live application at [StagePass Live Demo](https://stagepass-frontend-beta.vercel.app/).
2. Click **Sign In** in the navigation bar (or navigate to `/login`).
3. Log in using the `ADMIN` reviewer credentials shared privately with your evaluation submission.
4. Once authenticated, open **Admin Portal** from the navigation bar (or navigate to `/admin`) to access event management functionality, including creating events, editing event details and seat capacity, adding seats, and deleting events without existing bookings.

*(Standard `USER` accounts can also be created via **Create Account** at `/register` to evaluate public event discovery, ticket checkout, and cancellation flows.)*

---

## Screenshots

### Event Discovery & Multi-Filter Search
![StagePass Event Discovery Homepage](docs/screenshots/01-event-discovery.png)

### Event Details & Ticket Checkout
![StagePass Event Details and Checkout](docs/screenshots/02-event-details-checkout.png)

### My Bookings
![StagePass My Bookings](docs/screenshots/03-my-bookings.png)

### Admin Portal — Event Inventory Management
![StagePass Admin Portal](docs/screenshots/04-admin-portal.png)

### Mobile Responsive Discovery (`390x844`)
![StagePass Mobile Discovery View](docs/screenshots/05-mobile-discovery.png)

---

## Testing

Detailed verification results and the independent Principal Engineer audit report are recorded in:
- [docs/test-report.md](docs/test-report.md)
- [docs/FINAL_ENGINEERING_AUDIT.md](docs/FINAL_ENGINEERING_AUDIT.md)

### Run Commands
```bash
cd backend
npm test
npm run test:e2e
npm run lint
npm run build

cd ../frontend
npm test
npm run lint
npm run build
```

### Observed Verification Results
- **Backend Unit Tests (`npm test`)**: 2 suites passed, 5 tests passed (`RolesGuard` and `configureApp` proxy/throttling/CORS).
- **Backend E2E & Concurrency Tests (`npm run test:e2e`)**: 3 suites passed, 22 tests passed against PostgreSQL `event_booking_test` (authentication, authorization, CRUD, multi-filter search, monetary precision, historical price preservation, idempotency, 10-way & 2-way concurrent booking contention, and 5-way concurrent cancellation safety).
- **Frontend Tests (`npm test`)**: 4 test files passed, 15 tests passed using Vitest and React Testing Library.
- **Builds & Linting**: Both `backend` (`nest build`) and `frontend` (`tsc -b && vite build`) pass with 0 TypeScript errors and 0 ESLint errors.

---

## Deployment

StagePass is deployed in production with the frontend hosted on **Vercel**, the backend API hosted on **Render**, and persistence backed by **PostgreSQL**:

- **Live Frontend (Vercel):** [https://stagepass-frontend-beta.vercel.app/](https://stagepass-frontend-beta.vercel.app/)
- **Backend Health Check (Render):** [https://stagepass-api-54se.onrender.com/api/health](https://stagepass-api-54se.onrender.com/api/health) *(verifies API availability and PostgreSQL connectivity)*

### Hosting & Build Configuration
- **Backend (Render)**: [render.yaml](render.yaml) (for root Render Blueprint auto-discovery with `rootDir: backend`) and [backend/render.yaml](backend/render.yaml) configure `buildCommand: npm ci --include=dev && ./node_modules/.bin/prisma generate && npm run build`, `startCommand: ./node_modules/.bin/prisma migrate deploy && npm run start:prod`, Node.js `>=22.0.0`, and `healthCheckPath: /api/health`.
- **Frontend (Vercel)**: [frontend/vercel.json](frontend/vercel.json) configures SPA fallback rewrites (`/(.*) -> /index.html`). Set `VITE_API_BASE_URL` in Vercel project environment variables to the live Render API URL (`https://<your-render-service>.onrender.com/api`) and set `FRONTEND_URL` on Render to your deployed Vercel origin (`https://<your-vercel-app>.vercel.app`; trailing slashes are normalized and comma-separated origins are supported).
- **Database (PostgreSQL)**: Uses a managed **PostgreSQL** database configured via `DATABASE_URL` on Render so `./node_modules/.bin/prisma migrate deploy` applies schema migrations at startup.

### Required Environment Variables
- **Backend** (validated at startup by [backend/src/config/env.validation.ts](backend/src/config/env.validation.ts)): `DATABASE_URL`, `JWT_SECRET` (minimum 16 characters; auto-generated in Render blueprint), `JWT_EXPIRES_IN` (default `1d`), `PORT` (default `3000`), `FRONTEND_URL`, and `NODE_ENV` (`production` in deployed environments).
- **Development Seed Only** (ignored when `NODE_ENV=production`): `DEV_ADMIN_EMAIL`, `DEV_ADMIN_PASSWORD`, `DEV_ADMIN_NAME`.
- **Frontend**: `VITE_API_BASE_URL`.

### Production Admin Account Provisioning
In production (`NODE_ENV=production`), [backend/prisma/seed.ts](backend/prisma/seed.ts) intentionally skips creating demo users or default passwords, and public registration (`POST /api/auth/register`) always assigns `Role.USER`. To provision the first production administrator safely after deployment:
1. Open the Render Web Service **Shell** (or run against the production `DATABASE_URL` from a trusted operator terminal).
2. Execute [backend/prisma/create-admin.js](backend/prisma/create-admin.js) using explicit environment variables (no hardcoded passwords; requires a strong password of 8–128 characters with uppercase, lowercase, digit, and special character):
   ```bash
   ADMIN_NAME="StagePass Admin" ADMIN_EMAIL="admin@yourdomain.com" ADMIN_PASSWORD="YourStrongUniquePassword1!" npm run admin:create
   ```
3. Clear shell history / temporary variables after provisioning.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google DeepMind agentic coding assistant)** for requirement breakdown, architecture planning, backend/frontend TDD implementation, debugging, live browser verification, and documentation.
- **GitHub Copilot**: Used as an additional AI coding assistant during local IDE work to explore implementation approaches, obtain inline code suggestions, improve code readability, and review alternative solutions. I evaluated suggestions before using them and independently verified the resulting code through the project's tests and builds.
- **Google Stitch MCP** (`create_project`, `create_design_system`, `update_design_system`, `generate_screen_from_text`, `download_file`) for designing the visual system, design tokens, and all five desktop reference screens before writing React components.
- **Image Generation Subagent** alongside Stitch event photography for local 16:9 event banner assets stored in `frontend/public/images/events/`.

### How AI Contributed & What Was Verified Manually
1. **UI/UX Design Before Code**: Generated the StagePass design system (`#4F46E5` indigo primary, `#F8FAFC`/`#F8F9FF` canvas, Plus Jakarta Sans + Inter typography, `ROUND_EIGHT` geometry) and 5 desktop screens in Stitch first, then extracted exact Tailwind color and layout tokens into `frontend/tailwind.config.js` and reusable React components.
2. **Backend Architecture & Concurrency**: Used AI to scaffold the modular NestJS architecture (`auth`, `users`, `events`, `bookings`, `health`, `prisma`), and verified transactional locking (`SELECT ... FOR UPDATE` + conditional `updateMany`) through 22 Supertest acceptance tests against a real PostgreSQL 18 database, including 10-request parallel seat contention and 5-request parallel cancellation tests.
3. **Debugging & Build Verification**: Caught and fixed several subtle issues surfaced during test runs and builds:
   - Added `"esModuleInterop": true` to `backend/tsconfig.json` after Supertest failed with `(0, supertest_1.default) is not a function`.
   - Removed global `enableImplicitConversion` from `ValidationPipe` and kept `@Type(() => Number)` only on query DTOs so invalid JSON body types (`1.5`, strings) are strictly rejected.
   - Excluded `prisma/` and set `rootDir: "src"` in `backend/tsconfig.build.json` after discovering `nest build` initially emitted `dist/src/main.js` instead of `dist/main.js`.
   - Fixed frontend Vitest retry/toast assertions and verified all 5 core user/admin journeys in a real headless browser.
4. **Reflection**: AI tools supported development across design, scaffolding, and verification, while I reviewed the suggestions, made the final architectural and implementation decisions, and validated all behavior against tests and production builds. Combining Stitch-first UI design with strict Red-Green-Refactor e2e tests prevented generic dashboard drift and caught real concurrency, validation, and build packaging bugs early.

---

## Future Improvements

The following capabilities are **not yet implemented** and represent realistic next steps:
- **Seat Map & Tiered Pricing**: Interactive venue seating charts with VIP/General Admission ticket tiers.
- **Payment Gateway Integration**: Stripe Checkout / PaymentIntent webhooks coupled with short-lived seat holds (Redis or PostgreSQL TTL locks) during external payment confirmation.
- **Email Notifications & QR Passes**: Asynchronous job queue (BullMQ) to send booking confirmation emails and scannable QR entry tickets.
- **Cookie-Based Refresh Token Rotation**: Short-lived access tokens paired with rotating `HttpOnly` refresh tokens under a shared custom domain.
