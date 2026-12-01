# GoldenSync — Release Report

**Date:** 2026-11-30  
**Scope:** `final-touch.md` Phases 1–6 (local + staging/preview with test accounts)  
**App root:** `goldensync-web`

---

## 1. Verdict

**GO WITH CONDITIONS**

Reasons:
- Build, lint (0 errors), unit tests (134/134), and prod dependency audit (0 high+) pass after Phase 5 fixes.
- Core API journeys (auth, ownership, consent gate via `withApi`, semester/subject create, schedule, cron secret) verified by code trace + unit tests.
- Conditions that block a full **GO**: incomplete legal `[BLOCKER]` owner sign-off, no E2E suite, grade calculator remains browser-local (not server scores), `NEXT_PUBLIC_APP_URL` missing in local deploy check, backup/restore drill not executed in this session, launch feature subset / user scale / devices not confirmed by owner.

---

## 2. Results table

| Check | Status | Evidence |
|---|---|---|
| Architecture map | PASS | Phase 1 report; App Router + Clerk + Prisma/Neon + Vercel |
| Journey inventory | PASS | Phase 1 list; Phase 2 traces |
| `npm run lint` | PASS | Exit 0; 0 errors, 30 warnings (react-hooks / unused) after ignoring `.trigger/**` |
| Unit tests | PASS | `npm run test:unit` → 134 pass / 0 fail (pre- and post-fix) |
| Production build | PASS | `npm run build` exit 0 after `withApi` / incidents typing fix |
| Coverage % | N/A | No coverage tooling |
| Clean install from scratch | NOT TESTED | Deps already present |
| Logic: consent / ownership / cron | PASS | Phase 2 traces + unit tests |
| Logic: blob consent | PASS (fixed) | Was FAIL; now matches `withApi` |
| Logic: schedule idempotency | PASS (fixed) | Was gap; now `runIdempotent` + client key |
| Logic: calculator vs server scores | FAIL (accepted) | UI uses localStorage; copy already says “on this device”; `PUT .../scores` unused by calculator |
| `/dev/*` production gate | PASS (fixed) | `app/dev/layout.tsx` 404 on Vercel Production + local `next start`; Preview still allowed |
| E2E / browser UI matrix | NOT TESTED | No Playwright/Cypress |
| Load / perf targets | NOT TESTED | No agreed targets / no staging load run |
| Security hardening prompt | PARTIAL | Unit guards + audit; full prompt not re-run end-to-end |
| Legal `[BLOCKER]` checklist | BLOCKED | Owner/DPO must mark; AI must not self-certify |
| `deploy:check-env` (local) | FAIL | Missing required `NEXT_PUBLIC_APP_URL`; webhook/cron WARN |
| `npm run audit:prod` | PASS | 0 vulnerabilities at high+ |
| Backup restore drill | NOT TESTED | Procedure in `context/legal-requirements/working-papers/08-backup-restore-drill.md` |
| Production touch | N/A | Staging/preview only per owner |

---

## 3. Defects

### Fixed (Phase 5)

| ID | Sev | Title | Files | Fix |
|---|---|---|---|---|
| FT-D01 | S2 | Next build typecheck: `withApi` second arg optional | `lib/http/with-api.ts`, `app/api/internal/incidents/route.ts` | Required `RouteContext`; incidents wrapper aligned |
| FT-D02 | S2 | Blob upload skipped privacy consent | `app/api/blob/upload/route.ts` | `needsPrivacyConsent` after `ensureUser` |
| FT-D03 | S3 | `npm run lint` scanned `.trigger/tmp` | `eslint.config.mjs` | `globalIgnores` `.trigger/**` |
| FT-D04 | S3 | Schedule create not idempotent | `app/api/schedule/route.ts`, `lib/api/schedule.ts` | `runIdempotent` + `idempotent: true` |
| FT-D06 | S3 | `/dev/*` reachable on prod / local `next start` | `app/dev/layout.tsx`, demo/tokens pages, `proto-fab.tsx` | Shared layout 404; ProtoFab also checks `VERCEL_ENV` |

### Open / accepted

| ID | Sev | Title | Disposition |
|---|---|---|---|
| FT-D05 | S3 | Grade calculator is localStorage-only; server scores API unused by UI | **Accepted for this release** (feature freeze). UI already discloses “on this device”; full server sync is a later product change |
| FT-D07 | S3 | 30 ESLint react-hooks warnings | Accept; already warn-level |
| FT-D08 | Process | Legal `[BLOCKER]` items unchecked in `legal-requirements.md` | Owner/DPO evidence required |
| FT-D09 | Process | Local `NEXT_PUBLIC_APP_URL` unset | Set on Vercel Preview/Production (see `.env.example` / `DEPLOY.md`); not a code defect |
| FT-D10 | S4 | Pre-existing uncommitted UI (subject-card Eye, semester-picker, top-bar) + untracked PDF | Reconcile/commit separately before release tag |

---

## 4. Not tested / blocked — manual steps for owner

1. **Staging smoke (test account):** sign-up/in → consent → create semester → add subject (manual + PDF if Blob set) → edit plan/checklist → schedule class → calculator → notes → account export → withdraw consent → confirm re-gate → delete test account.  
2. **Fill `NEXT_PUBLIC_APP_URL`** (and Production Clerk keys) on Vercel Preview/Production.  
3. **Run backup restore drill** on a Neon branch (working paper 08); record RPO/RTO.  
4. **Complete legal `[BLOCKER]` checklist** with evidence; do not treat this report as legal compliance.  
5. **Confirm launch-must-work feature list**, devices/browsers, expected concurrent users.  
6. **Pilot:** small CSU test cohort before broad invite.  
7. After Production deploy, confirm `/dev/demo` and `/dev/tokens` return 404.

---

## 5. Known risks and owners

| Risk | Owner |
|---|---|
| Legal / NPC / CSU approvals incomplete | App PIC/DPO (Rengie Gogola) + CSU contact if campus rollout |
| Calculator grades not in DB / multi-device | Product owner — communicate “device-local” or schedule sync work |
| No automated E2E regressions | Maintainer — add Playwright when capacity allows |
| Soft-lock + Clerk session edge cases | Maintainer — monitor support during pilot |
| Syllabus PDF / Blob retention vs account delete lag | Documented in backup drill; PIC |

---

## 6. Deployment, rollback, smoke

### Deploy (from `goldensync-web/DEPLOY.md`)

1. Vercel root directory = `goldensync-web`.  
2. Set env vars (Clerk, `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, Blob, `CRON_SECRET`, webhook secret).  
3. Neon: `db:init` / `db:verify` / `db:apply-constraints` on the target DB (non-prod first).  
4. Deploy Preview → smoke → promote Production only after conditions above.  
5. Confirm `GET /api/health`.

### Rollback

1. Vercel → Deployments → promote previous good deployment.  
2. If schema changed: restore Neon branch/PITR per drill log (do not improvise on prod).

### Post-deploy smoke

1. `/sign-in` works with test user.  
2. Consent gate appears once; accept; dashboard loads.  
3. Create semester + subject; open overview.  
4. Soft refresh; data still present.  
5. Sign out / soft-lock Continue path.  
6. `/api/health` OK.

---

## Sign-off

| Role | Name | Date | Decision |
|---|---|---|---|
| Developer / Owner | | | |
| Tester | | | |
| Data Protection Officer | | | |
| CSU representative (if applicable) | | | |

**This report does not call the system bug-free, secure, or legally compliant.** It states what was tested in this session and what was not.

---

## Phase 5 code change summary

- `goldensync-web/lib/http/with-api.ts` — required route context for Next 16 types  
- `goldensync-web/app/api/internal/incidents/route.ts` — matching POST signature  
- `goldensync-web/app/api/blob/upload/route.ts` — privacy consent gate  
- `goldensync-web/eslint.config.mjs` — ignore `.trigger/**`  
- `goldensync-web/app/api/schedule/route.ts` + `lib/api/schedule.ts` — create idempotency  
- `goldensync-web/app/dev/layout.tsx` — production gate for all `/dev/*`  
- `goldensync-web/app/dev/demo/page.tsx`, `tokens/page.tsx` — rely on layout gate  
- `goldensync-web/components/dev/proto-fab.tsx` — also hide when `VERCEL_ENV=production`  

**Still not committed** (as of this report update): Phase 5 files above, plus prior UI edits (`subject-card`, `semester-picker`, `top-bar`), `release-report.md`, and untracked `goldensync-user-guide.pdf`.  
