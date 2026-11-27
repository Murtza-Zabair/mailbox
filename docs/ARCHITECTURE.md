# Architecture

## Service layer

`business-logic/orders/order-service.ts` owns order creation, idempotency, audit records, and retry behaviour. Route handlers only authenticate, validate request shape, and translate results into HTTP responses.

Alternative rejected: putting Prisma operations directly in route handlers. That duplicates business rules across endpoints and makes testing difficult.

## State machine

`business-logic/orders/order-state-machine.ts` defines the permitted order transitions: `PENDING → PROVISIONING → ACTIVE | FAILED` and `FAILED → PENDING`. `transitionOrder` uses this function, while the worker logs its automated transitions in the same audit trail.

Alternative rejected: allowing arbitrary status updates from an admin endpoint. That would permit invalid lifecycle changes such as `ACTIVE → PENDING`.

## Provider strategy

`business-logic/providers/mailbox-provider.ts` exposes a common `MailboxProvider` interface and selects a Google or Microsoft implementation by provider. The current implementations mock network time, occupied addresses, IDs, and a random failure rate.

Alternative rejected: provider-specific conditions in the worker. A strategy interface makes a real API implementation replaceable without changing queue logic.

## Database queue and worker

`ProvisioningJob` is a durable queue record created in the same transaction as an order. `business-logic/orders/provisioning-worker.ts` atomically changes a pending job to processing before doing work. It also atomically claims each mailbox. `scripts/worker.ts` is the separate, long-running worker entry point.

If a process crashes, a job lock that has timed out is released at worker start and mailbox records left in `PROVISIONING` return to `PENDING`. Existing active and failed mailbox results are preserved. This gives at-least-once job execution with idempotent claims, so concurrent workers do not process the same mailbox simultaneously.

Alternative rejected: starting an in-memory worker inside an API route. That is unreliable across server restarts and multiple Next.js instances.

## View models and networking

MobX view models under `viewmodel/` hold page state and orchestration. HTTP calls reside in `networking/`. Components render observable state and delegate interactions to view-model methods.

Alternative rejected: placing fetch and workflow state in React components. It would make UI components responsible for application behaviour and less reusable.
