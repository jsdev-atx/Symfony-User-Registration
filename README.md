# User Registration & Management System

Full-stack CRUD application built with Symfony 7 (PHP 8.2) and React 18 (TypeScript), running entirely in Docker.

## Quick Start

Prerequisites: Docker Desktop installed and running.

```bash
git clone <repo-url> && cd <repo-name>
docker compose up -d
```

That's it. Docker handles everything: Postgres, Composer dependencies, DB schema creation, cache warmup, and the frontend dev server.

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000

## Running Tests

```bash
# Create the test database (first time only)
docker compose exec db psql -U app -c "CREATE DATABASE app_test;"

# Backend tests (207 tests)
docker compose run --rm -e APP_ENV=test backend sh -c "composer install --quiet 2>/dev/null; php vendor/bin/phpunit"

# Frontend tests (17 tests)
docker compose run --rm frontend npm test
```

## Environment Configuration

All URLs and credentials are configurable via the root `.env` file. Defaults work out of the box.

| Variable                | Default           | Description            |
| ----------------------- | ----------------- | ---------------------- |
| `DB_NAME`               | app               | Postgres database name |
| `DB_USER`               | app               | Postgres username      |
| `DB_PASSWORD`           | app               | Postgres password      |
| `DB_PORT`               | 5432              | Postgres host port     |
| `BACKEND_PORT`          | 8000              | Backend host port      |
| `FRONTEND_PORT`         | 5173              | Frontend host port     |
| `APP_ENV`               | prod              | Symfony environment    |
| `APP_SECRET`            | changeme...       | Symfony secret         |
| `CORS_ALLOW_ORIGIN`     | localhost regex   | Allowed CORS origins   |
| `VITE_API_BASE_URL`     | /                 | Axios base URL         |
| `VITE_API_PROXY_TARGET` | http://backend:80 | Vite dev proxy target  |

## API Endpoints

| Method | Endpoint        | Description            |
| ------ | --------------- | ---------------------- |
| GET    | /api/users      | List users (paginated) |
| GET    | /api/users/{id} | Get single user        |
| POST   | /api/users      | Create user            |
| PUT    | /api/users/{id} | Update user            |
| DELETE | /api/users/{id} | Delete user            |

## Tech Stack

- Symfony 7, PHP 8.2, Doctrine ORM, PostgreSQL 16
- React 18, TypeScript, Vite, AG Grid, Axios
- Apache with opcache (prod mode) for fast API responses
- PHPUnit with property-based data providers, Vitest + fast-check

## Assumptions

- No authentication/authorization required for the API
- AG Grid Community edition (no enterprise license needed)
- Property-based tests use 20 iterations per property for fast CI runs
- CORS is configured via env variable, defaults to localhost

## What I'd Improve Given More Time

- Add authentication (Symfony Security + JWT)
- Add configurable page size and search/filter on the user table
- Add E2E tests with Playwright
- Add request rate limiting and input sanitization middleware
- Add OpenAPI/Swagger documentation for the API
