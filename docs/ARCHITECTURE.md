# Architecture

This project uses a feature-based MVC style. It keeps HTTP, business rules, validation, and persistence separate while staying simple enough for interviews and production learning.

## Runtime

```text
React + Tailwind UI
        |
Express routes/controllers
        |
Zod request validation
        |
Feature services
        |
PostgreSQL via pg Pool
```

## Folder Map

```text
src/app.js                    Express app, middleware, security headers
src/server.js                 HTTP server startup and graceful shutdown
src/config/                   environment and logger configuration
src/db/                       database clients and migrations
src/middleware/               auth, validation, logging, error handling
src/features/lms/             library management feature
src/features/*/*.routes.js    controller/route layer
src/features/*/*.service.js   business logic layer
src/features/*/*.schema.js    request validation layer
client/                       React + Tailwind source
scripts/db/                   migration and seed runners
```

## Why This Architecture

- Routes/controllers only handle HTTP concerns.
- Schemas validate input before business logic runs.
- Services own business rules such as book limits, returns, password reset, and reports.
- Database access stays behind `src/db/postgres.js`.
- React talks only to the API and does not know database details.

## Current LMS Modules

`src/features/lms/lms.routes.js`

- Auth endpoints
- Admin endpoints
- Student endpoints
- Book endpoints
- Loan endpoints
- Report endpoints

`src/features/lms/lms.service.js`

- Login and JWT creation
- Student creation and generated IDs
- Admin password reset
- Book allotment and return transactions
- Reporting queries

## Security Decisions

- Passwords are hashed with bcrypt.
- Temporary passwords are returned only once.
- JWT is required for protected routes.
- Admin-only routes use role middleware.
- Helmet sets CSP, referrer policy, frame protection, and content-type protection.
- SQL uses parameterized queries.

## Future Production Improvements

- Add refresh tokens or server-side sessions.
- Add audit logs for admin actions.
- Add migration tooling such as node-pg-migrate, Knex, Prisma, or Drizzle.
- Add API integration tests backed by a disposable Postgres container.
- Move secrets to a secret manager.
