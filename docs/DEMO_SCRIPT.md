# Demo Video Script

Use this as a 2–3 minute recording outline after adding the final video URL to `README.md`.

1. Start PostgreSQL, the Next.js app, and `npm run worker` in separate terminals.
2. Sign in as `chris@mailboxes.local` with `Mailbox123!`.
3. Create a Google or Microsoft order for a small mailbox count and show the order appears once, even if the submit request is repeated with the same idempotency key.
4. Open the order detail and show per-mailbox statuses changing from `PENDING` to `PROVISIONING` and then `ACTIVE` or `FAILED`.
5. Open the audit log and show the customer creation and worker state-transition entries.
6. Sign in as `admin@mailboxes.local`, open **Orders**, apply a provider/status filter, and open the same order.
7. Show the audit log on the admin order detail screen. If the entire order failed, use **Retry provisioning**. If only one mailbox failed, use **Retry mailbox** beside that row.
8. Run `npm run test:unit` and `npm run test:integration`.
