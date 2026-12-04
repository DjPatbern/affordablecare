**Team Member**
1. Victor Bernard Patrick
2. Chioma Joy Asiama
3. Preston Raphael Wekhanya Machanga

**Project Description:**
AffordableCare – Healthcare Access Platform

AffordableCare helps patients discover affordable healthcare services and book appointments while giving authorised providers tools to manage services, availability, and clinic schedules.

Patients can browse published services by category or location, compare clinic and service details, and choose an available appointment. They can create an account to book, then use their appointment history to reschedule or cancel. Clinic staff use the provider dashboard to publish services, add availability, and manage appointments for clinics they belong to.

## Local setup and deployment

1. Use Node.js 24 and run `npm ci`.
2. In a local `.env`, set `DATABASE_URL` to a pooled development database URL, `DIRECT_URL` to the direct URL for the same database, and `AUTH_SECRET` to a private random value of at least 32 characters.
3. Run `npm run db:generate`, `npm run db:migrate`, and `npm run db:status`. For a development or preview database, run `npm run db:seed` to load sample clinics, services, and availability.
4. Run `npm run dev` and open `http://localhost:3000`.

Deploy with Vercel using `npm run build`, which generates Prisma Client before building Next.js. Set the pooled runtime URL and a separate auth secret for each environment. Run the committed migrations against the production direct URL as a release step. See the [release verification guide](docs/release-verification.md) for the deployment and smoke-test sequence.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/services`, `/api/services/[serviceId]`, `/api/clinics/[clinicId]` | Browse public services and clinic details. |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Register a patient account, start a session, or clear the session. |
| GET | `/api/auth/me` | Read the current signed-in user. |
| GET, POST | `/api/appointments` | List appointments or book an available slot. |
| GET, PATCH | `/api/appointments/[appointmentId]` | Read or update an appointment, including cancellation. |
| POST | `/api/appointments/[appointmentId]/reschedule` | Move an appointment to an available slot. |
| GET | `/api/provider/appointments` | List appointments for the signed-in provider's clinics. |

## Product walkthrough

Open **Find care**, select a service with an available slot, and create or sign in to a patient account. Book the slot, then open **Appointments** to verify the booking and try rescheduling or cancelling. Use the seeded preview for this walkthrough.

For the provider walkthrough, open **Provider sign in** and create a provider account. From the clinic dashboard, add a clinic, publish its draft, and publish a service. Add a future slot, then open **Manage open slot** to change its time or remove it from booking. Existing reservations stay on their original slots.

## Known gaps

- Password recovery needs an email delivery service and reset-token workflow.
- Providers can publish their own clinic listings. Clinic identity verification and invitations for additional staff are separate onboarding improvements.

**Planning Documents:**

1. [Project specification](specs/001-affordablecare-platform/spec.md)
2. [Component architecture](docs/component-architecture.md)
3. [Design theme and branding](docs/design-system.md)
4. [Backend and database architecture](docs/backend-architecture.md)
5. [Week 04 ownership and coordination plan](docs/week-04-plan.md)
6. [Initial backlog](docs/backlog.md)

**Branching Strategy:**
1. No direct pushes.
2. All work happens on feature branches named by feature or task (For example, feature/user-auth).
3. Pull requests are required to merge into main and must be reviewed by at least one other team member.
