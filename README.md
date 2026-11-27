# Mailbox Order Manager

Internal order management for pre-warmed Google and Microsoft mailboxes.

> Demo video: record and add the required 2–3 minute link here before submission. It is intentionally not fabricated in this repository.

## Requirements

- Node.js 20+
- Docker Desktop / Docker Compose

## Quick start

```bash
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate dev
npm run db:seed
```

Start the web application and the worker in separate terminals:

```bash
npm run dev
npm run worker
```

Open `http://localhost:3000`.

## Seeded logins

All seeded accounts use the password `Mailbox123!`.

| Role | Email |
| --- | --- |
| Admin | `admin@mailboxes.local` |
| Customer | `chris@mailboxes.local` |
| Customer | `dana@mailboxes.local` |
| Customer | `mina@mailboxes.local` |
| Customer | `sam@mailboxes.local` |

## Tests

After the database is running and migrations are applied:

```bash
npm run test:unit
npm run test:integration
```

The integration test creates and cleans up its own customer and order. Run `npm run lint` and `npm run build` for broader checks.

## Behaviour

- A customer submits a domain, provider, and a mailbox count from 1 to 50.
- The browser holds one idempotency key for the whole form submission. Retrying the same request returns the existing order rather than creating another one.
- The background worker creates mailbox records one at a time through a mocked provider. Each provider call takes a few seconds and has an approximately 20% failure chance.
- An order becomes `ACTIVE` when at least one mailbox is provisioned. Individual failed mailboxes remain visible in the order detail. An order becomes `FAILED` only when no mailbox succeeds or when an unrecoverable worker error occurs.
- An administrator can retry a failed order. The retry resets failed mailboxes to pending and logs the `FAILED → PENDING` transition.
- Start the worker with `npm run worker`; web requests only enqueue jobs. Stale job locks are released when the worker starts, and atomic conditional updates prevent two workers from claiming the same job or mailbox.

## Project notes

- Architecture and design decisions: `docs/ARCHITECTURE.md`
- AI/tooling worklog: `docs/AI_WORKLOG.md`
- Development guidance: `CLAUDE.md`

## Known limitations

- Providers are mocks; no real mailbox account is created.
- The worker uses the database as a lightweight queue. A dedicated queue such as BullMQ/Redis would be a better fit for high-volume production work.
- No demo video is included yet.
