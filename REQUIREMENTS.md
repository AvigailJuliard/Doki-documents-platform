# Requirements

This project started as the final exercise of a Node.js course: build a server that stores documents, lets users create, update and view them, and records the history of every change. Data is stored in MongoDB.

## General rules

- Use `node-config` for configuration and Winston for logging.
- Documents live in folders. Each document stores its full path, and a shared path prefix means the same folder.
- Every request must carry an `X-User-Id` header. The user is the author of a document and the person who updates it. Users are not stored on the server and may have any ID.

## Documents

### Document

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | |
| `author` | string | User ID of the creator |
| `path` | string | Folder path of the document |
| `title` | string | |
| `content` | string | Not returned in list or details responses |
| `createdAt` | Date | |
| `lastUpdatedAt` | string | |
| `lastUpdatedBy` | string | User ID |

Document details are a lighter view: `id`, `author`, `path` and `title`.

### Endpoints

| Operation | Body | Returns |
| --- | --- | --- |
| Create a document | `path`, `title`, `content` | Details of the new document, without the content |
| List documents | none | A list of document details |
| Get a document by ID | none | The document |
| Update a document | fields to change | The updated document details |
| Delete a document | none | The deleted document details |
| Download as PDF | none | A PDF with the title and content |

The list endpoint accepts optional query parameters, and they can be combined:

- `pathPrefix`: documents in a specific folder
- `sortBy`: field name to sort by; a leading `-` sorts descending (for example `-lastUpdatedAt`)
- `author`: documents of a specific author

## History

### Operation

| Field | Type | Notes |
| --- | --- | --- |
| `user` | string | User ID |
| `documentId` | string | |
| `documentPath` | string | |
| `documentAuthor` | string | |
| `timestamp` | Date | |
| `operationType` | string | `CREATE`, `UPDATE` or `DELETE` |

### Endpoints

- **List operations**: always paginated with default paging parameters, newest first. Optional filters, which can be combined: `pathPrefix` (a folder or a single file), plus `user`, `documentId`, `documentAuthor` and `operationType`.
- **Clear history**: empties the history collection.

## Functional requirements

- **Authentication**: a request without `X-User-Id` is rejected with `401 Unauthorized`. A shared middleware validates the header and attaches the user ID to the request.
- **History recording**: every create, update and delete is stored as an operation. A middleware that runs after the operation does this, using the history service injected into it.
- **Validation**: request bodies are validated in a middleware. Query parameters are not validated; invalid ones are ignored.
- **Error handling**: an error middleware catches every error, returns a clear user-facing message and logs the full details to the console.
- **Status codes**: every case returns an appropriate status code with an explanatory message.

## Engineering requirements

- Separate the layers: API, service and data access, with utilities, middlewares and types in their own files.
- Test every endpoint in Postman and ship the collection with the project (`postman_collection.json`).
- Take all settings from configuration. No hard-coded values and no secrets in code. Provide `.env.example` so the project is easy to run.
- Log relevant events at the right level, in a structured way with context.
- Write clean code that follows conventions.

## Beyond the original scope

- A React client (`client/`)
- A bundled Hebrew font so PDF export renders Hebrew text correctly
- Automated unit and API tests that run against an in-memory MongoDB
- CI that type-checks, builds and tests the server and builds the client
- Documentation in English and Hebrew (`README.md`, `README.he.md`)
