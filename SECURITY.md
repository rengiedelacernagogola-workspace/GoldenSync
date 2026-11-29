# Security — GoldenSync

This document describes how GoldenSync handles security reports, day-to-day controls, and ongoing maintenance. **It does not claim the application is fully secure.** An independent security review or penetration test is recommended before treating the product as release-hardened.

**Not legal advice.** Privacy/DPA release gates live under [`context/legal-requirements/`](context/legal-requirements/).

## Reporting a vulnerability

Email the DPO / PIC: **rengiedelacernagogola@gmail.com**

Please include: affected URL or API path, steps to reproduce, impact, and whether any personal data may have been accessed. Do **not** attach real student PII or live secrets.

We aim to acknowledge reports within **72 hours** and to follow the breach playbook when personal data may be involved.

## Incident response (runbook)

Operational playbook (contain → escalate → notify → after-action):

- [`context/legal-requirements/working-papers/03-breach-response-plan.md`](context/legal-requirements/working-papers/03-breach-response-plan.md)

Ops insert-only log: `POST /api/internal/incidents` with `Authorization: Bearer $CRON_SECRET` (no passwords or full dumps in `metadata`).

## Architecture (short)

| Layer | Choice |
|---|---|
| App | Next.js on Vercel |
| Auth | Clerk (sessions, MFA settings in Clerk Dashboard) |
| Database | Neon Postgres via Prisma |
| Files | Vercel Blob (`ingest/{userId}/*.pdf`, private) |
| API gate | `withApi` — auth, soft-lock, same-origin on mutations, Zod, rate limits |
| Ownership | Server-side `requireOwned*` / semester `userId` checks |

Detailed Phase 1–3 analysis and finding IDs:

- [`context/legal-requirements/security-requirements/phase-1-3-security-report.md`](context/legal-requirements/security-requirements/phase-1-3-security-report.md)

## What students should expect

- HTTPS in production (Vercel).
- Sign-in via Clerk; soft-lock “Continue” within a short grace, or **Use another account** for shared devices.
- Consent gate before using app data features after notice updates.
- Account export and delete paths under Account (see privacy notice).

## Maintenance schedule

| Cadence | Task | Owner |
|---|---|---|
| Weekly | Review Vercel / Clerk error spikes; skim dependency Dependabot or `npm audit --omit=dev` | Engineering (PIC) |
| Monthly | Rotate or confirm age of `CRON_SECRET`, Blob token, DB URLs if policy requires; review Clerk admin MFA | PIC |
| Quarterly | Access review: who has Vercel / Neon / Clerk / GitHub admin | PIC |
| Quarterly | Run Neon **non-prod** restore drill ([`08-backup-restore-drill.md`](context/legal-requirements/working-papers/08-backup-restore-drill.md)) | PIC |
| Quarterly | Breach **tabletop** drill ([`03-breach-response-plan.md`](context/legal-requirements/working-papers/03-breach-response-plan.md) log) | PIC / DPO |
| On each release | CI green including `npm audit --omit=dev --audit-level=high`; smoke sign-in + one owned API | Engineering |
| On dependency alert | Patch Critical/High production deps before merge when feasible | Engineering |

## Remaining risks (owners)

| Risk | Severity | Status | Owner |
|---|---|---|---|
| Future route skips ownership → cross-user (IDOR) | High | Mitigated by guards; ongoing review | Engineering |
| Shared API rate limits (F-03) | Medium | **implemented but untested** until Upstash env set in prod | Engineering / PIC (create Upstash + set env) |
| Idempotency replay (F-07) | Low–Medium | **verified** (persist/replay wired; unit helpers) | Engineering |
| CSP still Report-Only (F-01) | Medium | **implemented but untested** in prod browsers | Engineering |
| Processor / console compromise (Clerk, Vercel, Neon) | High | **not verifiable** in app; MFA + DPAs | PIC |
| Backup restore unproven in log (D-02) | High (ops) | **not done** | PIC |
| Breach tabletop not signed in log (D-01) | Medium (ops) | **not done** (desk review only) | PIC / DPO |
| Lint/tsc baseline debt | Low (eng quality) | Open | Engineering |

## Verification labels (Phase 5 snapshot)

| Item | Label |
|---|---|
| Unit tests (incl. security guards) | **verified** |
| `npm audit --omit=dev --audit-level=high` | **verified** (clean after zod override) |
| Access matrix scaffold test | **verified** (scaffold only — not full runtime IDOR suite) |
| F-02 blob soft-lock / same-origin | **verified** (unit) |
| F-04 health deep gate | **verified** (unit contract) |
| F-08 cron timing-safe compare | **verified** (unit) |
| F-01 security headers / CSP-RO | **implemented but untested** (browser/prod) |
| F-05 `/dev/*` production gate | **implemented but untested** (prod) |
| CI audit gate | **implemented** (see workflow) |
| Neon restore live drill | **not done** |
| Live breach tabletop | **not done** |
| F-03 Upstash shared rate limit | **implemented but untested** (set `UPSTASH_REDIS_REST_*` on Vercel) |
| F-07 idempotency persist | **verified** (unit + code path) |
| Independent pentest | **not done** — **recommended before launch** |

## Prefer framework defaults

Do not invent cryptography. Prefer Clerk, Vercel, Neon, and Prisma features. Ask before adding paid security products or breaking auth changes.
