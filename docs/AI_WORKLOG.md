# AI Worklog

## Tooling disclosure

This implementation was developed in this workspace with Codex, not Claude Code. The take-home brief asks specifically for Claude Code evidence; it would be inaccurate to claim Claude Code was used. This document records the actual assistance and review process and should not be relabelled as Claude Code evidence.

## Planning approach

1. Convert the business rules into a state machine and identify the persisted records needed for idempotency, auditability, and safe worker ownership.
2. Deliver the critical path first: Prisma schema, seed users, authentication, order creation, and provider/worker abstraction.
3. Add customer and administrator UI separately, keeping networking and observable state outside components.
4. Review failures against the brief, then add worker recovery, validation, tests, Docker setup, and submission documentation.

## Key prompts or requests

1. “Create the Prisma schema for users, orders, mailboxes, logs, and provider-safe provisioning.”
2. “Keep the required order lifecycle and make order creation idempotent.”
3. “Implement mocked Google and Microsoft providers with asynchronous provisioning and random failures.”
4. “Add a customer dashboard, admin list, mailbox detail, status filters, retry, and audit log.”
5. “Review the implementation against the interview task and correct any gaps.”

## AI output reviewed and corrected

| Issue | Why it was wrong | Correction |
| --- | --- | --- |
| A partial mailbox failure made the whole order `FAILED`. | A usable order with active mailboxes should remain active and show per-mailbox failures. | The worker now marks an order `ACTIVE` when at least one mailbox succeeds; only all-failed orders are `FAILED`. |
| An API route started an in-memory worker. | It is unsafe across restarts and multiple web instances. | The app now creates a durable `ProvisioningJob`; `npm run worker` handles jobs separately and recovers stale locks. |
| The create form generated an idempotency key during prerender. | Next.js production rendering rejects unstable client crypto calls during prerender. | The form now creates and retains its key only at the user's first submission attempt. |
| The admin retry control only covered fully failed orders. | A partial-success order can still have individual failed mailboxes worth retrying. | Admin order detail now supports retrying an individual failed mailbox and records it in the audit log. |

## Manual work and verification

- Reviewed the state transitions and rejection rules against the specification.
- Verified generated Prisma migrations and seeded login accounts against the running local database.
- Ran the worker in a separate process and checked that it starts with `.env` configuration.
- Added and ran state-machine unit tests plus Prisma-backed order idempotency and mailbox retry integration tests.
- Ran TypeScript, ESLint, and a production Webpack build.

## Time by phase

| Phase | Approximate time |
| --- | ---: |
| Schema, migration, seed, and authentication | 45 minutes |
| Order service, state machine, providers, and worker | 75 minutes |
| Customer and administrator screens | 60 minutes |
| Review fixes, tests, and documentation | 60 minutes |
| **Total** | **4 hours** |

## Remaining submission work

- Record a truthful 2–3 minute demo video and replace the README placeholder with its URL.
- Confirm the repository history follows the desired commit granularity before final submission.
