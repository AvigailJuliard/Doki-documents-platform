# Contributing

Thanks for taking the time to contribute to Doki Documents Platform.

## Prerequisites

- Node.js 22 or newer
- npm
- A MongoDB instance (local or Atlas) to run the server. **Tests do not need one**: they run against an in-memory MongoDB.

## Getting started

```bash
# Server
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm run dev

# Client (in a second terminal)
cd client
npm install
```

See the scripts in `client/package.json` for running the client locally.

Set the values in `.env` according to the comments in `.env.example`. Never commit `.env`.

## Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the server with auto-restart |
| `npm run typecheck` | Type-checks the server without emitting files |
| `npm run build` | Compiles the server to `dist/` |
| `npm test` | Runs unit and API tests (Vitest, Supertest, in-memory MongoDB) |
| `npm run format` | Formats `src/` with Prettier |
| `cd client && npm run build` | Builds the client |

## Workflow

1. Branch from an up-to-date `main`.
2. Name the branch by type: `feat/...`, `fix/...`, `docs/...`, `test/...`, `ci/...`.
3. Keep changes focused. One concern per pull request.
4. Add or update tests for any behavior change.
5. Run `npm run typecheck`, `npm run build` and `npm test` before pushing.
6. Open a pull request against `main` with a short summary and a list of changes.
7. Merge only when the `Server` and `Client` CI checks are green.

## Commit messages

Use a short, imperative subject line that says what the commit does:

```
Add history filtering by operation type
Fix page background in dark theme
```

## Code style

- TypeScript with strict typing, no `any` unless unavoidable.
- Keep the layers separate: `api` (routes), `services` (business logic), `dal` (database access), plus `middlewares`, `types` and `utils`.
- Read every configurable value from `config/` or environment variables. No hard-coded settings or secrets.
- Log relevant events with an appropriate level and structured context.

## Reporting issues

Open an issue with the steps to reproduce, the expected behavior, the actual behavior, and your Node.js version.
