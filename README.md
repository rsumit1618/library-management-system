# Node Express Docker JSON API

Production-minded Express backend with JSON-file persistence, Docker support, automated tests, and a small browser console for testing API responses.

## Features

- Express API with `/health` and versioned `/api/v1` routes
- JSON database stored in `data/db.json`
- Atomic JSON writes to reduce corruption risk
- Zod request validation
- Helmet, CORS, compression, rate limiting, request logging
- Web UI at `/` for creating, listing, updating, deleting records
- Node test runner plus Supertest
- Dockerfile, Docker Compose, healthchecks
- GitHub Actions CI

## Quick Start

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000`.

## API

```http
GET /health
GET /api/v1
GET /api/v1/items
GET /api/v1/items/:id
POST /api/v1/items
PATCH /api/v1/items/:id
DELETE /api/v1/items/:id
```

Create payload:

```json
{
  "name": "Example item",
  "description": "Stored in JSON",
  "status": "active"
}
```

## Docker

```bash
cp .env.example .env
docker compose up --build
```

The Compose volume `json_api_data` persists the JSON database between container restarts.

## Production Notes

This service is structured like a live backend, but JSON-file storage is best for small internal tools, demos, and tests. For high-concurrency production traffic, replace `src/db/jsonStore.js` with PostgreSQL, MySQL, MongoDB, or another managed database while keeping the route and service boundaries.

Recommended deployment settings:

- Set `NODE_ENV=production`
- Configure a specific `CORS_ORIGIN`
- Run behind a reverse proxy or load balancer with TLS
- Keep `data/db.json` on persistent storage
- Monitor `/health`
- Keep CI required before merging to `main`

## Git Repository Workflow

Suggested branch rules:

- `main` is protected and deployable
- all changes go through pull requests
- CI must pass before merge
- use Conventional Commits, for example `feat: add item API`

Useful commands:

```bash
git init
git add .
git commit -m "feat: scaffold production express json api"
```

## MCP Setup Notes

GitHub MCP is available in this Codex environment for repository and PR workflows, but this local folder does not yet have a GitHub remote. After creating a GitHub repository, add the remote:

```bash
git remote add origin https://github.com/<owner>/<repo>.git
git branch -M main
git push -u origin main
```

For Docker MCP, install or enable your Docker MCP server in your client and point it at this project. The service is already prepared with `Dockerfile`, `docker-compose.yml`, and healthchecks.
