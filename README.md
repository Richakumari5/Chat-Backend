# Chat Backend

A TypeScript chat API with PostgreSQL as the source of truth for users, chats and membership, and Firebase Firestore for messages, read receipts and per-user last-seen state.

## Architecture

Requests follow `routes -> validation -> controllers -> services -> repositories`. Controllers are transport-only; business rules live in `ChatService`; SQL and Firestore access are isolated in repositories.

PostgreSQL protects direct-chat uniqueness with normalized participant order and a partial unique index. Firestore messages are stored at `chats/{chatId}/messages/{messageId}`. Read users are kept as a `readBy` array; last seen is independent at `chats/{chatId}/lastSeen/{userId}` and updated transactionally.

## Run locally (PowerShell)

Copy `.env.example` to `.env`, set a dedicated local PostgreSQL database URL, then run `npm install`, `npm run db:migrate`, `npm run db:seed`, and `npm run dev`. Configure Firebase Admin with Application Default Credentials (`GOOGLE_APPLICATION_CREDENTIALS`) or a project configured in the environment. For local Firestore set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`.

After Firebase Auth users are created, map each Firebase UID to the seeded application user before testing production authentication:

```sql
UPDATE users SET firebase_uid = '<firebase-uid>' WHERE email = 'alice@example.test';
```

## Endpoints

`POST /chat/create`, `POST /chat/:chatId/message/send`, `GET /chat/:chatId/messages?limit=50&cursor=...`, `POST /chat/:chatId/message/:messageId/read`, `POST /chat/:chatId/lastseen`, `GET /user/:userId/chats`, `GET /health`, and `GET /ready`. OpenAPI source is in `docs/openapi.yaml`, with interactive Swagger UI available at `/api-docs`.

Responses use `{ success, message, data }`; failures use `{ success: false, message, errors? }`.

## Authentication and authorization

Production requests must send `Authorization: Bearer <Firebase ID token>`. Firebase `uid` values are stored as strings in `users.firebase_uid` and mapped to the internal numeric application user ID. For local development and tests only, the API accepts `X-Development-User-Id` or the endpoint identity field; this fallback is disabled outside development/test environments. Middleware authenticates the caller first, route authorization resolves and checks the application identity, and the service layer performs the final PostgreSQL chat-membership check before sensitive operations.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`, and `npm test`. Use isolated PostgreSQL and Firestore emulator instances for integration tests. `GET /ready` checks PostgreSQL and initializes the Firestore client; the server also verifies PostgreSQL before listening.

## ZIP for transfer

```powershell
Compress-Archive -Path src,tests,docs,package.json,package-lock.json,tsconfig.json,.env.example,.gitignore,README.md -DestinationPath chat-backend.zip -Force
```
