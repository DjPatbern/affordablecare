# AffordableCare release verification

Use Node.js 24 and run `npm ci`. The build script generates Prisma Client before running Next.js. Migrations and seed data run separately.

## Development and preview

1. In Neon, identify the development branch and its endpoint. Set `DATABASE_URL` to its pooled connection and `DIRECT_URL` to its direct connection in the ignored local `.env`. Set `AUTH_SECRET` to a private random value of at least 32 characters.
2. From the integration checkout, run `npm run db:migrate`, `npm run db:status`, and then `npm run db:seed` on the development database.
3. Select the same branch in the Neon SQL editor and run the read-only check below. If using a separate Neon branch for the Vercel preview, repeat this setup on that branch.
4. Set the Preview `DATABASE_URL` and `AUTH_SECRET` in Vercel, set Node.js to 24.x, and deploy the integration branch.
5. Verify directory filters, registration, sign-in, booking, appointment history, rescheduling, cancellation, and sign-out. From **Provider sign in**, create a provider account, add and publish a clinic, and verify service editing, slot creation, editing and removal, clinic isolation, and appointment status changes. The sample seed creates provider records without login passwords. Use a self-service account to exercise the provider dashboard.

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

Expect the six application tables and `_prisma_migrations`.

## Production

After the preview is verified, confirm the production Neon endpoint and run the approved migrations as a dedicated release step using the production direct connection. Configure the production pooled runtime URL and a separate auth secret in Vercel. Keep sample seed data in development. Deploy the reviewed merge to `main` and verify the public directory and a controlled sign-in.

Password recovery requires a configured email delivery service and a reset-token workflow. It remains outside this release until that integration is available.
