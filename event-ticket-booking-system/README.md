# Event Ticket Booking System

A full-stack SPA for discovering events, booking tickets, and managing bookings. Admin users can create, update, delete events, and add seats.

## Tech stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, React Router
- **Backend:** Node.js, Express, TypeScript, Prisma ORM
- **Database:** PostgreSQL (persistent; not in-memory)
- **Authentication:** JWT, bcrypt, role-based authorization
- **Tests:** Jest, Supertest

## Features

- User registration and login with JWT authentication.
- Public upcoming-events listing and multi-field event search.
- Admin-only event creation, editing, deletion, and seat additions.
- Authenticated ticket booking with validation and atomic seat decrement.
- Booking history and owner-only cancellation before the event starts.
- Cancellation restores seats and cannot be repeated.
- Unique event codes and server-side validation.
- Responsive React UI with event search, booking, and My Bookings screens.

## Requirements

- Node.js 20+
- npm 10+
- PostgreSQL 14+

## Local setup

### 1. Database

Create a PostgreSQL database, for example:

```sql
CREATE DATABASE event_booking;
```

### 2. Backend

```bash
cd backend
cp .env.example .env
```

Set `DATABASE_URL` and `JWT_SECRET` in `backend/.env`.

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

The API runs at `http://localhost:4000`. The seed script creates an admin account and sample events. Configure the admin credentials in `.env` before running the seed.

### 3. Frontend

In a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`).

## Environment variables

Backend (`backend/.env`):

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random secret (32+ characters recommended) |
| `JWT_EXPIRES_IN` | Token lifetime, default `1d` |
| `PORT` | API port, default `4000` |
| `CLIENT_ORIGIN` | Frontend origin, default `http://localhost:5173` |
| `ADMIN_NAME` | Seed admin name |
| `ADMIN_EMAIL` | Seed admin email |
| `ADMIN_PASSWORD` | Seed admin password |

Frontend (`frontend/.env`):

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend base URL, default `http://localhost:4000/api` |

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/events` | Public | Upcoming events |
| GET | `/api/events/search` | Public | Search/filter events |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/:id` | Admin | Update event |
| DELETE | `/api/events/:id` | Admin | Delete event |
| POST | `/api/events/:id/book` | User | Book tickets |
| POST | `/api/events/:id/add-seats` | Admin | Add seats |
| GET | `/api/bookings/me` | User | Current user's bookings |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel booking |

Send `Authorization: Bearer <token>` for protected routes.

### Event payload

```json
{
  "eventCode": "MUSIC-2027-01",
  "name": "Live Music Night",
  "venue": "City Auditorium",
  "category": "CONCERT",
  "startsAt": "2027-01-20T18:30:00.000Z",
  "ticketPrice": 499,
  "seatsAvailable": 150
}
```

### Search query parameters

`name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`.

## Business rules and implementation notes

- Event codes are unique in PostgreSQL and duplicate conflicts return HTTP `409`.
- Ticket quantity must be a positive integer and cannot exceed availability.
- Booking rejects events that have already started.
- Seat decrement and booking creation run in a database transaction. The decrement uses a conditional update to prevent overselling under concurrent requests.
- The booking stores the unit price and total at booking time.
- Cancellation is restricted to the booking owner, before event start, and only while status is `CONFIRMED`. Seat restoration and status update run in a transaction.
- Events are listed only if their start time is in the future.
- Passwords are hashed with bcrypt; passwords are never returned by API responses.

## Tests

```bash
cd backend
npm install
npm test
npm run test:coverage
```

Tests cover registration/login, event code uniqueness, invalid ticket quantities, overselling, successful booking, ownership checks, cancellation, and repeat cancellation. The test database must be a separate PostgreSQL database configured by `TEST_DATABASE_URL` (or a dedicated `DATABASE_URL`). Apply migrations before running tests.

**Test report:** Run `npm run test:coverage` and save the actual output as `backend/test-report.txt`. No test results are claimed in this repository until you run the suite in your environment.

## TDD and Git workflow

This project is structured to support a Red-Green-Refactor workflow. For an assessment submission, create a fresh repository and commit in small steps, writing each test before its implementation. Suggested sequence:

1. `test: add registration and login acceptance tests`
2. `feat: implement JWT authentication`
3. `test: cover event creation and unique event codes`
4. `feat: implement admin event management`
5. `test: cover booking validation and seat concurrency`
6. `feat: implement transactional ticket booking`
7. `test: cover booking ownership and cancellation`
8. `feat: implement cancellation and seat restoration`
9. `feat: build responsive React event experience`
10. `docs: document setup, tests, and AI usage`

Do not backdate commits or claim that these commits already exist. Make commits as you actually complete and verify each step.

## My AI Usage

I used **ChatGPT (OpenAI)** as an AI assistant while planning and generating the initial project structure, API scaffolding, validation and transaction logic, frontend scaffolding, test examples, and documentation.

I reviewed the generated design and code as a starting point. Before submitting, I must personally install dependencies, configure PostgreSQL, run migrations, execute the tests, exercise the UI and API, inspect the implementation, and fix any issues. AI output is not treated as proof that the application works or that tests pass. I should be ready to explain the database transaction strategy, authorization checks, validation, test cases, and any changes I make.

AI-assisted commits must include a truthful co-author trailer using the exact format requested in the assessment. Example:

```text
feat: implement transactional booking

Used ChatGPT to draft the initial implementation; reviewed and tested the changes.

Co-authored-by: ChatGPT <AI@users.noreply.github.com>
```

Use this only on commits where AI assistance was actually used, and describe the assistance accurately.

## Screenshots

Add genuine screenshots after running the application to `docs/screenshots/` and embed them here. Screenshots are intentionally not fabricated.

## AI prompt history

The `prompts/` directory contains a note explaining how to add exported, unedited AI conversation history. Add the complete original export for every AI session used on this assessment before submission. Do not submit a summary in place of the required exports.
