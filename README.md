# User Registration & Management System

Full-stack CRUD application built with Symfony 7 (PHP 8.2) and React 18 (TypeScript).

## Setup

Prerequisites: Docker Desktop installed and running.

```bash
# Start both services
docker compose up

# Backend: http://localhost:8000
# Frontend: http://localhost:5173
```

The backend uses PostgreSQL via a Docker container. The database is created automatically by Docker Compose.

## Running Tests

```bash
# Backend (207 tests, unit + property-based)
# First run only: create the test database
docker compose exec db psql -U app -c "CREATE DATABASE app_test;"

docker compose run --rm -e APP_ENV=test backend php vendor/bin/phpunit

# Frontend (17 tests, unit + property-based with fast-check)
docker compose run --rm frontend npm test
```

## Tech Stack

- **Backend:** Symfony 7, PHP 8.2, Doctrine ORM, PostgreSQL 16
- **Frontend:** React 18, TypeScript, Vite, AG Grid, Axios
- **Testing:** PHPUnit (property-based via data providers), Vitest + fast-check

## API Endpoints

| Method | Endpoint        | Description            |
| ------ | --------------- | ---------------------- |
| GET    | /api/users      | List users (paginated) |
| GET    | /api/users/{id} | Get single user        |
| POST   | /api/users      | Create user            |
| PUT    | /api/users/{id} | Update user            |
| DELETE | /api/users/{id} | Delete user            |

## Assumptions

- CORS is configured for localhost:5173 (Vite dev server)
- No authentication/authorization required for the API
- AG Grid Community edition (no enterprise license needed)
- Property-based tests use 20 iterations per property for fast CI runs

## What I'd Improve Given More Time

- Add authentication (Symfony Security + JWT)
- Add API pagination controls to the frontend (configurable page size)
- Add search/filter functionality on the user table
- Add E2E tests with Playwright
- Add request rate limiting and input sanitization middleware
- Move inline styles in React components to CSS modules
- Add OpenAPI/Swagger documentation for the API
