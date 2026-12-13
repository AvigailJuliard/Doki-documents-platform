[https://github.com/AvigailJuliard/Doki-documents-platform/raw/refs/heads/main/docs/media/doki-screen-recording.mp4](https://github.com/user-attachments/assets/33f2fb82-a68a-49f6-b19e-3a0a0e586cdc)

# Doki Documents Platform

[![CI](https://github.com/AvigailJuliard/Doki-documents-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/AvigailJuliard/Doki-documents-platform/actions/workflows/ci.yml)
[README בעברית](README.he.md) · [Contributing](CONTRIBUTING.md) · [MIT License](LICENSE)

Doki is a document management platform built with Node.js, TypeScript, Express, MongoDB and React. It supports document creation and editing, path-based organization, activity history and PDF export through a Hebrew, right-to-left interface.

## Features

- Create, view, update and delete documents.
- Organize documents using path-based categories and folders.
- Search by title, path or author; filter and sort the library.
- Switch between grid and list views.
- Export documents as PDFs with Hebrew font support.
- Review create, update and delete activity in a searchable timeline.
- Use the interface in Hebrew with light and dark themes.
- Explore the API with the included Postman collection.

## Technologies

### Backend

- Node.js and TypeScript
- Express 5 and Zod
- MongoDB and Mongoose
- PDFKit, Winston, `node-config` and dotenv

### Frontend

- React and TypeScript
- Vite
- Heebo font

### Testing

- Vitest and Supertest
- `mongodb-memory-server`

## Requirements

- Node.js 22 or later
- npm
- Local MongoDB or [MongoDB Atlas](https://www.mongodb.com/atlas)

## Installation and Local Development

1. Install backend dependencies and configure the environment:

   ```powershell
   npm install
   Copy-Item .env.example .env
   ```

2. Set `MONGO_URI` in `.env` if MongoDB is not available at the local default address.

3. Start the API from the repository root:

   ```powershell
   npm run dev
   ```

   The API is available at `http://localhost:3000`.

4. In a separate terminal, install and start the client:

   ```powershell
   cd client
   npm install
   npm run dev
   ```

   Open the Vite URL, normally `http://localhost:5173`. Vite proxies `/api` requests to port `3000`.

## Useful Commands

```powershell
npm run build                 # Build the backend
npm start                     # Run the built backend
npm run typecheck             # Type-check the backend without emitting files
npm test                      # Run backend unit and API tests
npm --prefix client run build # Type-check and build the frontend
npm --prefix client run typecheck
```

Load demonstration data with `node scripts/seed.mjs`. Add `--reset` only when using a development database.

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | API HTTP port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/documents_platform` | MongoDB connection URI |
| `LOG_LEVEL` | `info` | Winston log level |
| `PDF_FONT_PATH` | `fonts/Heebo-Regular.ttf` | Font used for PDF export |

Other server, pagination and PDF settings are defined in `config/default.json`.

## API Authentication

Every API request must include the `X-User-Id` header:

```text
X-User-Id: example-user
```

This header attributes document and history operations to a user; it is **not authentication**.

## Main Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/documents` | Create a document |
| `GET` | `/api/documents` | List and filter documents |
| `GET` | `/api/documents/:id` | Get a document |
| `PUT` | `/api/documents/:id` | Update a document |
| `DELETE` | `/api/documents/:id` | Delete a document |
| `GET` | `/api/documents/:id/pdf` | Download a PDF |
| `GET` | `/api/history` | List activity history |
| `DELETE` | `/api/history` | Clear the current user's history |

The [Postman collection](postman_collection.json) includes example requests.

## Project Structure

```text
src/
  api/             Express route handlers
  dal/             MongoDB connection and data access
  middlewares/     Validation, user attribution, history and errors
  services/        Document, history and PDF logic
  types/           Shared TypeScript types
  utils/           Query parsing, errors and logging
  app.ts           Express application setup
  index.ts         API entry point
client/            React and Vite application
config/            Default and environment configuration
tests/             Unit and API tests
scripts/           Sample-data seeding
docs/              Documentation, screenshots and screen recording
```

## Security

- Keep `.env`, database credentials and other secrets out of source control.
- Use a separate database for development and testing.
- `X-User-Id` is only an attribution header. Production deployments require real authentication and authorization.
- Request bodies are validated and size-limited; unexpected errors do not expose stack traces to API clients.

## Contributing and License

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines. This project is distributed under the [MIT License](LICENSE).
