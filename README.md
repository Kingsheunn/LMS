# INSTITUTE LMS

INSTITUTE is a learning management system built with Next.js, Prisma, Better Auth, Stripe, and PostgreSQL. It supports instructor course authoring, learner progress, payments, and role-based access.

## Live Demo

- App: [https://institute-learning-platform.netlify.app](https://institute-learning-platform.netlify.app)
- API docs: [https://institute-learning-platform.netlify.app/api-docs](https://institute-learning-platform.netlify.app/api-docs)

## Highlights

- Public course catalog with published-course filtering, course detail pages, and responsive learner-facing UI.
- Account sign-in, password changes, email verification/resend, password recovery, instructor approval, and admin user moderation. Account emails require SMTP configuration.
- Instructor course creation, publish-readiness validation, module rename/delete, curriculum ordering, lesson resources, thumbnail uploads, and course deletion.
- Learner enrollment, free lesson previews, progress completion, PDFs/attachments, comments, reviews, and wishlists.
- Printable completion certificates after an enrolled learner completes every lesson. Browser printing supports saving a PDF.
- Stripe checkout and signed webhooks for paid-course enrollment, plus enrollment history and recent payment receipts in Settings.
- Prisma-backed persistence with targeted tests for access control, publishing gates, checkout, progress, comments, attachments, and authoring APIs.
- Interactive Swagger/OpenAPI docs for the app-owned API surface.

## API Documentation

The app serves its own OpenAPI document and an interactive Swagger UI for the app-owned API surface:

- Live Swagger UI: [https://institute-learning-platform.netlify.app/api-docs](https://institute-learning-platform.netlify.app/api-docs)
- Machine-readable OpenAPI JSON: [https://institute-learning-platform.netlify.app/api/openapi](https://institute-learning-platform.netlify.app/api/openapi)
- Local Swagger UI: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)
- Local OpenAPI JSON: [http://localhost:3000/api/openapi](http://localhost:3000/api/openapi)

The public landing navbar also includes a subtle `API` link for visitor access.

## Tech Stack

- **Framework:** Next.js 16 App Router, React 19, TypeScript
- **Data:** Prisma ORM, PostgreSQL
- **Auth:** Better Auth with role-aware server-side authorization helpers
- **Payments:** Stripe Checkout and signed webhooks
- **UI:** Tailwind CSS, Radix UI primitives, lucide-react
- **Testing:** Vitest, route-level tests, focused security/access-control coverage
- **API Docs:** OpenAPI 3.0 document served by the app and rendered with Swagger UI

## Getting Started

Install dependencies:

```bash
npm ci
```

Create a local environment file from the template:

```bash
cp .env.example .env
```

Set the required values in `.env`, especially:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET` with at least 32 high-entropy characters
- `BETTER_AUTH_URL`
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` if testing checkout/webhooks
- SMTP settings and `EMAIL_FROM` for account emails
- Cloudinary cloud name and upload preset for image uploads

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Service configuration

Set `BETTER_AUTH_URL` to the exact deployed origin, including `https://`, so browser sign-in and checkout return URLs use the current hostname. New passwords must contain 8–128 characters. Existing accounts can continue signing in without being forced to verify their email again.

Account verification and reset links use SMTP. For Gmail, enable 2-Step Verification and create an app password, then configure:

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-address@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM="INSTITUTE <your-address@gmail.com>"
```

Keep these values in an ignored local environment file or the deployment's secret settings. Use the Gmail address authorized by the SMTP account as the sender. Port `587` uses STARTTLS; port `465` uses implicit TLS. Email delivery is unavailable until valid credentials are configured. Request a reset at `/forgot-password` or resend verification at `/verify`.

For Stripe, use test keys during verification and register `/api/webhook/stripe` for `checkout.session.completed`. Save that endpoint's signing secret as `STRIPE_WEBHOOK_SECRET`; the Checkout API key and webhook secret are separate values. Settings shows the user's full enrollment history and their receipts among the latest 100 completed Stripe checkouts. Historical charge amounts come from Stripe, not current course prices.

Thumbnail uploads use the Cloudinary cloud name and unsigned upload preset configured in `.env.example` (server-only `CLOUDINARY_CLOUD_NAME` and `CLOUDINARY_UPLOAD_PRESET` are also supported). Course uploads require approved instructor ownership or admin access and accept JPEG, PNG or WebP images up to 4 MiB.

Certificates are available at `/course/{courseId}/certificate` to the enrolled account after all course lessons are complete. They show the completion date from saved progress and the enrollment ID as the certificate ID.

## Demo data

For a local development database, set `SEED_ADMIN_PASSWORD` and
`SEED_INSTRUCTOR_PASSWORD` to unique passwords in your ignored `.env` file.
`SEED_ADMIN_EMAIL` defaults to `admin@example.com`.

Run `npx prisma db seed` after configuring the database. The seed creates
privileged demo accounts and replaces demo course content, so use a dedicated
development database. It stops before database writes if either password is missing.

## Verification

Use the project verification script before shipping changes:

```bash
npm run verify
```

On constrained local machines, the production build may need:

```bash
NODE_OPTIONS=--max-old-space-size=4096 npm run build
```

The current dependency audit target is zero known vulnerabilities:

```bash
npm audit
```

## Verification scope

The automated suite covers unit and route behavior, including access checks and provider failure paths. A passing suite does not establish live email delivery, image storage, or successful payment enrollment. Verify those configured services and the authenticated browser flows separately before a release.
