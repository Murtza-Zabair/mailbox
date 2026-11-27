# Development Guide

## Local workflow

1. Start PostgreSQL with `docker compose up -d`.
2. Apply Prisma migrations and seed the database.
3. Run the Next.js application and `npm run worker` in separate terminals.
4. Run unit and integration tests before submitting changes.

## Conventions

- Keep business rules in `business-logic/`, not API routes or React components.
- Keep transport calls in `networking/` and observable UI state in `viewmodel/`.
- Preserve the order state machine and write an audit log for every status transition.
- Do not put provider-specific logic in the queue worker; extend the provider strategy instead.

## Tooling disclosure

This repository was worked on with Codex in this session. This file is a project guide, not evidence that Claude Code was used.
