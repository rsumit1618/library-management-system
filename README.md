# Library Management System

Production-style Node.js, Express, React, Tailwind, and PostgreSQL library management project.

## Stack

- Node.js + Express API
- PostgreSQL with migrations and seed scripts
- React + Tailwind web app built with Vite
- JWT auth with admin and student roles
- Helmet security headers, CORS, rate limiting, validation, structured logging
- Docker Compose for API + Postgres

## Architecture

The backend follows a production-style flow:

```text
route -> controller -> service -> repository -> PostgreSQL
```

For the LMS feature:

```text
src/features/lms/lms.routes.js
src/features/lms/lms.controller.js
src/features/lms/lms.service.js
src/features/lms/lms.repository.js
src/features/lms/lms.schema.js
```

## Credentials

Seeded admin:

```text
admin@library.local
Admin@12345
```

Seeded student example:

```text
STU-2026-001-AAR
Student@123
```

Admin-created students get memorable generated IDs like `STU-2026-051-SUM`.

## Local Setup

Install dependencies:

```bash
npm install
```

Create `.env` from `.env.example`, then start PostgreSQL. If Docker is installed:

```bash
docker compose up -d postgres
npm run db:setup
npm run build
npm start
```

Open:

```text
http://localhost:3000
```

Health check:

```text
http://localhost:3000/health
```

PostgreSQL for pgAdmin:

```text
Host: localhost
Port: 5433
Database: library_management
Username: lms_user
Password: lms_password
```

## Docker

```bash
docker compose up --build
```

Then initialize database once:

```bash
docker compose run --rm api npm run db:setup
```

## Important Environment Variables

```text
DATABASE_URL=postgres://lms_user:lms_password@postgres:5432/library_management
JWT_SECRET=change-this-to-a-long-random-production-secret
ADMIN_EMAIL=admin@library.local
ADMIN_PASSWORD=Admin@12345
STUDENT_DEFAULT_PASSWORD=Student@123
```

Use a long random `JWT_SECRET` in production.

When running Node directly from Windows instead of Docker, use:

```text
DATABASE_URL=postgres://lms_user:lms_password@localhost:5433/library_management
```

Do not commit `.env`, database dumps, private keys, backups, or local upload files. See [Production Setup](docs/PRODUCTION_SETUP.md).

## API Inventory

Base URL:

```text
/api/v1/lms
```

Auth:

```http
POST /auth/login
GET /auth/me
```

Admin dashboard and students:

```http
GET /admin/dashboard
GET /students
POST /students
GET /students/:studentId
GET /students/:studentId/loans
```

Student portal:

```http
GET /me/loans
```

Books and categories:

```http
GET /categories
GET /books
POST /books
GET /books/available
```

Loans:

```http
GET /loans
POST /loans
POST /loans/:loanId/return
```

Reports and interview-practice queries:

```http
GET /reports/students-with-books
GET /reports/students-without-books
GET /reports/students-more-than-3-books
GET /reports/overdue
GET /reports/not-returned-3-months
GET /reports/category-stats
GET /reports/top-borrowed-books
GET /reports/department-stats
```

The React UI exposes these as one-click admin query buttons.

## Data Model

Core tables:

- `users`
- `students`
- `categories`
- `books`
- `loans`

Seed data includes:

- 1 admin
- 50 students
- 8 categories
- 20 books
- active loans
- students with more than 3 books
- loans not returned for more than 3 months
- overdue examples

## Production Notes

- Run behind HTTPS.
- Change all default credentials and secrets.
- Protect database credentials with a secret manager.
- Keep migrations versioned.
- Require CI before merging to `main`.
- Add real observability in deployment: logs, metrics, tracing, and alerting.

## More Docs

- [Architecture](docs/ARCHITECTURE.md)
- [Release Process](docs/RELEASE_PROCESS.md)
- [Production Setup](docs/PRODUCTION_SETUP.md)
