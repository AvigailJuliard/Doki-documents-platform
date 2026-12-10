# Doki: Documents Platform

[![CI](https://github.com/AvigailJuliard/Doki-documents-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/AvigailJuliard/Doki-documents-platform/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![Tests](https://img.shields.io/badge/tests-72%20passing-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

A full-stack documents platform: a REST API for creating and managing documents, tracking every change in an audit history, and exporting documents to PDF, plus a Hebrew (RTL) React client with light and dark themes.

[עברית](README.he.md)

![Documents, light theme](docs/screenshots/documents-light.png)

<table>
  <tr>
    <td><img src="docs/screenshots/documents-dark.png" alt="Documents, dark theme"></td>
    <td><img src="docs/screenshots/history.png" alt="History timeline"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/document-view.png" alt="Document view"></td>
    <td><img src="docs/screenshots/pdf-export.png" alt="PDF export"></td>
  </tr>
</table>

## Features

- Create, read, update and delete documents
- Filter documents by path prefix and author, and sort by any field
- Export a document as a PDF with Hebrew text support (PDFKit)
- Automatic audit history: every create, update and delete is recorded with the user, document and timestamp
- Filter history by user, document, path, author and operation type, with pagination
- Request validation with Zod
- Consistent JSON error responses, with the full error details logged on the server
- Structured logging with Winston
- Layered configuration with `node-config` and environment variables
- 72 automated tests: unit tests and API integration tests against an in-memory MongoDB
- CI with GitHub Actions: type check, build and tests on every push and pull request
- React + TypeScript client: search, pagination, view, edit, delete, PDF download, history timeline, dark mode
- Seed script that fills the database with realistic sample documents
- Postman collection for the whole API

## Architecture

```mermaid
flowchart LR
    Client["React client (Vite)"] -->|"/api, X-User-Id header"| Routes["Express routes"]
    Routes --> Validation["Validation (Zod)"]
    Validation --> History["History middleware"]
    History --> Services["Services (business logic, PDF)"]
    Services --> DAL["Data access layer"]
    DAL --> DB[("MongoDB")]
```

## Tech stack

| Layer   | Technologies                                                       |
| ------- | ------------------------------------------------------------------ |
| Server  | Node.js, TypeScript, Express 5, Mongoose, Zod, Winston             |
| PDF     | PDFKit                                                             |
| Config  | node-config, dotenv                                                |
| Client  | React, TypeScript, Vite                                            |
| Testing | Vitest, Supertest, mongodb-memory-server                           |
| Tooling | tsx, Prettier, GitHub Actions                                      |

## Getting started

### Prerequisites

- Node.js 22 or later
- npm
- MongoDB, either local or [MongoDB Atlas](https://www.mongodb.com/atlas)

### Run the server

```bash
npm install
cp .env.example .env        # on Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

The API is available at `http://localhost:3000`.

To build and run the compiled server:

```bash
npm run build
npm start
```

### Run the client

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. During development Vite proxies `/api` to the server on port 3000.

### Load sample data

With the server running:

```bash
node scripts/seed.mjs
```

This creates 8 sample documents through the REST API, so the history is populated too. Add `--reset` to delete all existing documents first.

### PDF font

PDF export uses [Heebo](https://fonts.google.com/specimen/Heebo), an open-source font with Hebrew support (SIL Open Font License), included in `fonts/`. No setup is needed. To use another TrueType font that contains Hebrew glyphs, set `PDF_FONT_PATH` to its path.

## Configuration

Defaults live in `config/default.json`. These environment variables override them:

| Variable        | Default                                        | Description                          |
| --------------- | ---------------------------------------------- | ------------------------------------ |
| `PORT`          | `3000`                                         | HTTP port                            |
| `MONGO_URI`     | `mongodb://127.0.0.1:27017/documents_platform` | MongoDB connection string            |
| `LOG_LEVEL`     | `info`                                         | Winston log level                    |
| `PDF_FONT_PATH` | `fonts/Heebo-Regular.ttf`                      | Font file used when exporting to PDF |

Other settings (request body limit, pagination defaults, PDF layout, the name of the user header) are in `config/default.json`.

## API reference

Every request must include the header `X-User-Id`. Its value is stored as the document author and as the user who performed each operation in the history.

### Documents: `/api/documents`

| Method   | Path       | Description                                                   |
| -------- | ---------- | ------------------------------------------------------------- |
| `POST`   | `/`        | Create a document. Body: `path`, `title`, `content`           |
| `GET`    | `/`        | List documents (id, author, path, title)                      |
| `GET`    | `/:id`     | Get a full document, including content and update details     |
| `GET`    | `/:id/pdf` | Download the document as a PDF                                |
| `PUT`    | `/:id`     | Update a document. Body: any of `path`, `title`, `content`    |
| `DELETE` | `/:id`     | Delete a document                                             |

Query parameters for `GET /api/documents`:

| Parameter    | Description                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| `pathPrefix` | Return documents at this path or inside it. `/a/b` matches `/a/b/c` but not `/a/bc`                                   |
| `author`     | Return documents by this author                                                                                       |
| `sortBy`     | One of `id`, `author`, `path`, `title`, `createdAt`, `lastUpdatedAt`, `lastUpdatedBy`. Prefix with `-` for descending |

### History: `/api/history`

| Method   | Path | Description                                      |
| -------- | ---- | ------------------------------------------------ |
| `GET`    | `/`  | List recorded operations, filtered and paginated |
| `DELETE` | `/`  | Clear the recorded history                       |

Query parameters:

| Parameter        | Description                                       |
| ---------------- | ------------------------------------------------- |
| `operationType`  | `CREATE`, `UPDATE` or `DELETE`                    |
| `pathPrefix`     | Operations on documents at this path or inside it |
| `user`           | Operations performed by this user                 |
| `documentId`     | Operations on this document                       |
| `documentAuthor` | Operations on documents by this author            |
| `page`           | Page number, default `1`                          |
| `limit`          | Page size, default `10`, maximum `100`            |

Response shape:

```json
{
  "data": [
    {
      "user": "user-1",
      "documentId": "6b1afd97df659622f1f9a207",
      "documentPath": "/product/specs",
      "documentAuthor": "user-1",
      "timestamp": "2026-12-10T18:00:00.000Z",
      "operationType": "CREATE"
    }
  ],
  "page": 1,
  "limit": 10,
  "totalItems": 1,
  "totalPages": 1
}
```

### Errors

Every error uses the same JSON shape. Validation errors (`400`) also include `details`.

```json
{
  "status": 401,
  "message": "Missing required header: X-User-Id"
}
```

| Status | When                                                         |
| ------ | ------------------------------------------------------------ |
| `400`  | Invalid request body, or malformed JSON                      |
| `401`  | The `X-User-Id` header is missing                            |
| `404`  | Unknown route, or a document that does not exist             |
| `413`  | Request body larger than the configured limit                |
| `415`  | Unsupported media type                                       |
| `500`  | Unexpected server error. The response never exposes internals |

A ready-made [Postman collection](postman_collection.json) covers all endpoints.

## Testing

```bash
npm test
```

The suite has 72 tests and needs no database installed:

| Suite                           | Tests | What it covers                                                          |
| ------------------------------- | ----- | ----------------------------------------------------------------------- |
| `tests/unit/query.test.ts`      | 25    | Parsing of `pathPrefix`, sorting and pagination parameters              |
| `tests/unit/validation.test.ts` | 14    | Request body validation                                                 |
| `tests/api/app.test.ts`         | 5     | Authentication, unknown routes and error responses                      |
| `tests/api/documents.api.test.ts` | 20  | Document CRUD, filtering, sorting and PDF export                        |
| `tests/api/history.api.test.ts` | 8     | History recording, filtering, pagination and clearing                   |

The API tests start the real Express app and send HTTP requests with Supertest. They run against an in-memory MongoDB (`mongodb-memory-server`), so they exercise the real Mongoose layer and leave no data behind. The first run downloads a MongoDB binary, which CI caches.

## Design decisions

- **Layers with one job each.** Routes parse HTTP, services hold the business logic, and the data access layer is the only code that knows about MongoDB. Swapping the database or testing a layer in isolation does not touch the others.
- **History as middleware.** Recording an operation is not the business of the documents service. A middleware runs after each create, update or delete and writes the operation, so the audit trail lives in one place instead of being repeated in every handler.
- **One error middleware.** Handlers throw typed errors. A single middleware maps them to status codes and a stable response shape, and logs the full context (user, route, query, stack) on the server while the client only sees a safe message.
- **Prefix matching on folder boundaries.** `pathPrefix=/a/b` matches `/a/b/c` but not `/a/bc`, because a path prefix means a folder, not a string prefix.
- **Stable history order.** History is sorted by timestamp and then by `_id`, so pagination does not skip or repeat operations that share a timestamp.
- **Invalid IDs are not found, not errors.** A malformed document ID returns `404` instead of a database cast error.
- **Configuration over constants.** Ports, limits, pagination, PDF layout and even the name of the user header come from `config/`, and secrets come from the environment.
- **A bundled font for PDF.** The default PDF fonts have no Hebrew glyphs, so the project ships an open-source font and the path is configurable.
- **Tests against a real database engine.** Mocking Mongoose would hide query bugs, so the API tests use an in-memory MongoDB.

## Project structure

```
src/
  api/             Route definitions (documents, history)
  dal/             Data access layer (connection, documents, history)
  middlewares/     Authentication, validation, history recording and errors
  services/        Business logic and PDF generation
  types/           Shared TypeScript types
  utils/           Helpers, including query parsing, errors and logger
  app.ts           Express app setup
  index.ts         Server entry point
client/            React + Vite frontend
config/            node-config files
tests/             Unit tests, API tests and test helpers
scripts/           Seed script
docs/screenshots/  Images used in this README
.github/workflows/ CI pipeline
```

## Scripts

| Command             | Description                            |
| ------------------- | -------------------------------------- |
| `npm run dev`       | Start the server with automatic reload |
| `npm run build`     | Compile TypeScript to `dist/`          |
| `npm start`         | Run the compiled server                |
| `npm test`          | Run all tests                          |
| `npm run typecheck` | Type check without emitting files      |
| `npm run format`    | Format `src/` with Prettier            |

## Security notes

- Never commit `.env`. It is listed in `.gitignore`.
- Keep real connection strings out of the code. Use environment variables.
- Use a separate database for development.
- The `X-User-Id` header identifies a user but does **not** authenticate one: anyone can send any value. This matches the scope of the exercise. A production system would replace it with real authentication, such as JWT or sessions.
- Request bodies are validated and limited in size, and unexpected errors never return stack traces or internal messages to the client.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The original exercise requirements are in [REQUIREMENTS.md](REQUIREMENTS.md).

## License

Released under the [MIT License](LICENSE).

## Roadmap

- Public deployment (MongoDB Atlas, Render, Vercel)
- Real authentication in place of the `X-User-Id` header
