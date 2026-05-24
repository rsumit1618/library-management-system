# Architecture

This project uses a feature-based Controller-Service-Repository style. It keeps HTTP, business rules, validation, and persistence separate while staying simple enough for interviews and production learning.

## Runtime

```text
React + Tailwind UI
        |
Express routes
        |
Controllers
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
src/features/*/*.routes.js    route mapping and middleware composition
src/features/*/*.controller.js HTTP controller layer
src/features/*/*.service.js   business logic layer
src/features/*/*.repository.js database query layer
src/features/*/*.schema.js    request validation layer
client/                       React + Tailwind source
scripts/db/                   migration and seed runners
```

## Why This Architecture

- Routes only map URLs to middleware and controllers.
- Controllers only handle request/response concerns.
- Schemas validate input before business logic runs.
- Services own business rules such as book limits, returns, password reset, and reports.
- Repositories own SQL and database reads/writes.
- Database connection pooling stays behind `src/db/postgres.js`.
- React talks only to the API and does not know database details.

## Current LMS Modules

`src/features/lms/lms.routes.js`

- Auth route mapping
- Admin route mapping
- Student route mapping
- Book route mapping
- Loan route mapping
- Report route mapping

`src/features/lms/lms.controller.js`

- Reads request params/query/body
- Calls services
- Sets HTTP status codes
- Sends JSON response envelopes

`src/features/lms/lms.service.js`

- Login and JWT creation
- Student creation and generated IDs
- Admin password reset
- Book allotment and return transactions
- Reporting queries

`src/features/lms/lms.repository.js`

- SQL queries
- Insert/update/select operations
- Report query SQL
- Transaction-aware query functions

## Security Decisions

- Passwords are hashed with bcrypt.
- Temporary passwords are returned only once.
- JWT is required for protected routes.
- Admin-only routes use role middleware.
- Helmet sets CSP, referrer policy, frame protection, and content-type protection.
- SQL uses parameterized queries.

## Request Flow Example

```text
POST /api/v1/lms/students
        |
lms.routes.js
        |
authenticate + requireRole + validateBody
        |
lms.controller.js
        |
lms.service.js
        |
lms.repository.js
        |
PostgreSQL
```

## SOLID Mapping

- Single Responsibility: routes, controllers, services, repositories, and schemas each have one job.
- Open/Closed: new endpoints can add controller/service/repository methods without rewriting unrelated layers.
- Liskov Substitution: repository methods return stable contracts that services can rely on.
- Interface Segregation: controllers call only the service methods they need.
- Dependency Inversion: services depend on repository functions instead of raw HTTP or UI details.

## Future Production Improvements

- Add refresh tokens or server-side sessions.
- Add audit logs for admin actions.
- Add migration tooling such as node-pg-migrate, Knex, Prisma, or Drizzle.
- Add API integration tests backed by a disposable Postgres container.
- Move secrets to a secret manager.
