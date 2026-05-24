# Production Project Setup

This document explains how to create, run, secure, test, and maintain this project like a production backend.

## 1. Project Foundation

Use this stack:

- Node.js 20+ or 22+
- Express
- PostgreSQL
- React + Tailwind
- Docker Compose
- GitHub repository
- Environment variables for secrets

Core commands:

```bash
npm install
npm run lint
npm test
npm run build
```

Recommended backend architecture:

```text
route -> controller -> service -> repository -> database
```

In this project:

```text
src/features/lms/lms.routes.js
src/features/lms/lms.controller.js
src/features/lms/lms.service.js
src/features/lms/lms.repository.js
src/features/lms/lms.schema.js
```

## 2. Secure Files

Never commit secrets.

Do not push:

```text
.env
.env.local
.env.production
.env.staging
*.pem
*.key
*.crt
*.p12
*.dump
*.sql
*.bak
backups/
uploads/
secrets/
docker-compose.override.yml
```

Safe to push:

```text
.env.example
Dockerfile
docker-compose.yml
src/db/migrations/*
scripts/db/*
docs/*
```

`.env.example` should contain placeholder values only.

If a secret is accidentally committed:

1. Rotate the secret immediately.
2. Remove it from current files.
3. Consider history cleanup with a tool such as `git filter-repo` or BFG.
4. Force-push only after the team agrees, because it rewrites history.

## 3. Local Docker Setup

Start database:

```bash
docker compose up -d postgres
```

Initialize database:

```bash
docker compose run --rm api npm run db:setup
```

Start full app:

```bash
docker compose up -d api
```

Check containers:

```bash
docker compose ps
```

## 4. PostgreSQL Access

App container uses:

```text
postgres://lms_user:lms_password@postgres:5432/library_management
```

Node running directly from Windows uses:

```text
postgres://lms_user:lms_password@localhost:5433/library_management
```

pgAdmin from Windows uses:

```text
Host: localhost
Port: 5433
Database: library_management
Username: lms_user
Password: lms_password
```

Tables:

```text
users
students
categories
books
loans
```

Verify with:

```bash
docker compose exec postgres psql -U lms_user -d library_management -c "\dt"
```

## 5. URLs For Testing

Frontend:

```text
http://localhost:3000
```

Health check:

```text
http://localhost:3000/health
```

API base:

```text
http://localhost:3000/api/v1/lms
```

Admin login:

```text
admin@library.local
Admin@12345
```

Student login:

```text
STU-2026-001-AAR
Student@123
```

pgAdmin:

```text
localhost:5433
library_management
```

## 6. Production Environment Checklist

Before production:

- Change `JWT_SECRET`.
- Change `ADMIN_PASSWORD`.
- Change database password.
- Use HTTPS.
- Use a managed database or protected VM database.
- Store secrets in a secret manager.
- Disable default demo credentials.
- Configure backup and restore.
- Configure logging and monitoring.
- Add CI/CD before production deployment.

## 7. Backend Security Checklist

Already included:

- Helmet security headers
- CSP
- rate limiting
- CORS
- bcrypt password hashing
- JWT auth
- role-based admin/student access
- Zod validation
- parameterized SQL queries

Recommended next:

- refresh token strategy
- audit log table
- account lockout after failed login attempts
- password expiry/reset email flow
- request ID tracing

## 8. Database Release Rules

Migrations live in:

```text
src/db/migrations/
```

Rules:

- Never edit an already-deployed migration.
- Add a new migration for each schema change.
- Keep migrations backward compatible when possible.
- For large table changes, use expand-and-contract migration strategy.

Example expand-and-contract:

1. Add nullable new column.
2. Deploy code that writes both old and new fields.
3. Backfill old rows.
4. Deploy code that reads new field.
5. Later remove old field in a major release.

## 9. Git Workflow

Recommended branches:

```text
main
feature/*
fix/*
release/*
hotfix/*
```

Commit examples:

```text
feat: add student password reset
fix: correct overdue report query
docs: add production setup guide
chore: update docker config
```

Before pushing:

```bash
npm run lint
npm test
npm run build
docker compose build api
```

## 10. API Versioning Rule

Current API:

```text
/api/v1/lms
```

Backward compatible changes can stay in `v1`.

Examples:

- add optional query parameter
- add optional response field
- add new endpoint

Breaking changes require `v2`.

Examples:

- remove field
- rename field
- change field type
- make optional field required
- change auth behavior

Old app should keep using:

```text
/api/v1/lms
```

New app can use:

```text
/api/v2/lms
```
