# CSIBER Result Portal

[![CI](https://github.com/rkhatib252-lang/csiber-result-portal/actions/workflows/ci.yml/badge.svg)](https://github.com/rkhatib252-lang/csiber-result-portal/actions/workflows/ci.yml)

Academic result management application built with Next.js, Prisma and PostgreSQL.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs) ![React](https://img.shields.io/badge/React-19-20232A?logo=react) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

> Active development · Synthetic demo data only · Not an official CSIBER deployment.

## Features

- Student result search and viewing
- Admin authentication and result management
- Excel/CSV result import
- Result calculation and grade handling
- PDF marksheet generation and QR-code support
- Academic hierarchy and synthetic demo seed data

## Architecture

```mermaid
flowchart LR
  U[Student / Admin] --> W[Next.js application]
  W --> A[Application logic and API]
  A --> P[Prisma ORM]
  P --> D[(PostgreSQL)]
  A --> R[PDF and QR utilities]
```

The Prisma schema models users, departments, courses, class years, students, semesters, subjects and results.

## Technology stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Prisma 5 · PostgreSQL · PDFKit · QRCode · @keep-lts/xlsx

## Local development (Windows PowerShell)

Prerequisites: Git, Node.js 22 or newer supported LTS release, npm and PostgreSQL. Create a dedicated empty development database and restricted database role before proceeding.

```powershell
git clone https://github.com/rkhatib252-lang/csiber-result-portal.git
cd csiber-result-portal
npm.cmd ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env -ErrorAction Stop }
```

Only copy the example if no local .env exists; preserve any existing configuration. Edit .env locally and set DATABASE_URL to the dedicated database. Set SEED_ADMIN_PASSWORD if using the demo seed. Set AUTH_SECRET to a unique cryptographically random value of at least 32 UTF-8 bytes in every environment. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and store it only in your local environment or deployment secret manager. Rotating the secret invalidates existing sessions. Never commit credentials.

Review the Prisma schema and available migrations before database setup. For a new, disposable development database only, the following initializes the schema; do not point this command at an existing or production database.

```powershell
npx.cmd prisma generate
npx.cmd prisma db push
npm.cmd run dev
```

Open http://localhost:3000.

Optional demo data: review prisma/seed.ts before running npm.cmd run db:seed. Run it only against an isolated demo database. Setup instructions are documented from the repository configuration, not a newly executed runtime test.

## Quality checks

```powershell
npm.cmd run lint
node --test tests/auth-security.test.cjs
npx.cmd tsc --noEmit
npm.cmd run build
```

The repository also includes test-regression.js; review its prerequisites and database effects before execution.

## Repository layout

| Path | Purpose |
| --- | --- |
| app/ | Next.js application |
| components/ | UI components |
| lib/ | Shared application utilities |
| prisma/ | Database schema and related files |
| .github/ | GitHub configuration |
| middleware.ts | Request middleware |

## Login throttling

Both login endpoints use a PostgreSQL-backed, atomic per-identifier limit of 10 attempts per 10 minutes, including successful attempts. The limit applies across server instances. Identifiers are stored as keyed digests. Requests over the limit return HTTP 429 and Retry-After.

The additive LoginRateLimit migration must be applied to an approved isolated test database before testing login. Existing deployments require a reviewed migration and AUTH_SECRET configuration before rollout. Do not deploy this branch until these prerequisites are met. Configure periodic deletion of expired throttle records and trusted gateway-level request limits before public deployment: per-account throttling alone does not stop distributed account enumeration or account lockout abuse.

## Security and contributions

Use synthetic records only. Do not publish real student results, credentials or database dumps. See [Security policy](SECURITY.md), [Contribution guide](CONTRIBUTING.md) and [License](LICENSE).

## Roadmap

- Validate local setup and automated regression checks
- Improve accessibility and documentation
- Capture screenshots using synthetic student records
- Review authentication, authorization and import validation

Maintained by [Rehan Khatib](https://github.com/rkhatib252-lang).
