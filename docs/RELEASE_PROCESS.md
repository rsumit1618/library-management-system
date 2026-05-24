# Release Process

This project should use semantic versioning:

```text
MAJOR.MINOR.PATCH
```

- PATCH: small backward-compatible fixes.
- MINOR: new backward-compatible features or endpoints.
- MAJOR: breaking changes.

## Small Fix Release

Example: fix password reset text, correct report query, repair Docker config.

1. Create branch:

```bash
git checkout -b fix/password-reset-copy
```

2. Change code.

3. Run checks:

```bash
npm run lint
npm test
npm run build
docker compose build api
```

4. Update files if needed:

```text
README.md
docs/*
package.json version patch
```

5. Commit:

```bash
git add .
git commit -m "fix: correct password reset response"
```

6. Push and open PR:

```bash
git push -u origin fix/password-reset-copy
```

7. Merge after review and CI.

## Minor Release

Example: add a new optional API parameter that old apps can ignore.

If old app calls:

```http
GET /api/v1/lms/books?search=clean
```

and new app needs:

```http
GET /api/v1/lms/books?search=clean&availability=available
```

This is backward compatible because:

- Old parameter behavior still works.
- New parameter is optional.
- Response shape remains compatible.
- Existing required fields are not removed or renamed.

Files usually changed:

```text
src/features/lms/lms.schema.js
src/features/lms/lms.service.js
src/features/lms/lms.routes.js
client/src/main.jsx
README.md
docs/RELEASE_PROCESS.md if process changes
tests/* if behavior is testable
package.json version minor
```

## Major Release

Example: old API cannot support the new contract safely.

Do not break `/api/v1` directly. Add `/api/v2`.

Recommended structure:

```text
src/features/lms/v1/
src/features/lms/v2/
```

or:

```text
src/routes/v1.js
src/routes/v2.js
```

Rules:

- Keep `/api/v1/...` working for old apps.
- Add `/api/v2/...` for new apps.
- Mark v1 as deprecated in docs.
- Add response headers if useful:

```http
Deprecation: true
Sunset: Wed, 31 Dec 2026 23:59:59 GMT
```

Files usually changed:

```text
src/routes/index.js
src/features/lms/v2/*
src/features/lms/v1/* if deprecation headers are added
client/src/main.jsx or a new client route
README.md
docs/API_VERSIONING.md
package.json version major
```

## API Compatibility Checklist

Backward-compatible:

- Add optional request query parameter.
- Add optional request body field.
- Add response field.
- Add new endpoint.
- Add new enum value only if old clients ignore unknown values.

Breaking:

- Remove a field.
- Rename a field.
- Change field type.
- Make optional field required.
- Change meaning of existing field.
- Remove endpoint.
- Change authentication behavior.

## Example: Old And New Apps Both Work

Old app:

```http
GET /api/v1/lms/books
```

New app:

```http
GET /api/v1/lms/books?availability=available
```

Implementation:

- Add `availability` as optional in schema.
- In service, apply filter only if present.
- Keep default behavior unchanged when parameter is absent.

If default behavior must change, create:

```http
GET /api/v2/lms/books
```

and leave:

```http
GET /api/v1/lms/books
```

unchanged.
