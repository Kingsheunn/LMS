# Session Todo

## Objective
- Fix the remaining practical LMS authoring gaps: persisted curriculum ordering, real course deletion, and safe lint cleanup.

## Scope
- Current approved slice:
  1. Persist module reorder changes.
  2. Persist lesson reorder changes.
  3. Replace the inert course delete button with a real instructor-owned delete flow.
  4. Clean safe lint warnings without redesigning unrelated UI.

## Assumptions
- No production data migration should be applied without an explicit migration plan.
- No new dependency should be added unless existing Next.js, Prisma, Better Auth, Radix, and local components cannot solve the problem.
- Because this folder has no git metadata, changes must be kept small, documented, and verified by file/test output rather than commits.
- Current local app is available at `http://localhost:3001`.

## Risks
- The requested scope crosses security, backend, frontend, and product workflows.
- Some fixes may require schema changes, seeded data, or business-rule decisions not documented in the repo.
- Publishing real courses or adding real lesson content may require product/content decisions, not just code.
- Authenticated UI testing is limited unless the user approves use of known local test/admin credentials.

## Implementation Steps
- [x] Read current docs, audit notes, and relevant skills.
- [x] Refresh this session todo.
- [x] Get explicit approval on implementation scope and unresolved decisions.
- [x] Implement the approved first slice with tests before broad UI polish.
- [x] Verify with targeted tests, lint, typecheck, build, and Browser screenshots.
- [x] Update progress and lessons if needed.
- [x] Add failing tests for publish-readiness and lesson update behavior.
- [x] Implement publish-readiness helper and route enforcement.
- [x] Implement lesson update route.
- [x] Wire real selected lesson editing in the instructor curriculum tab.
- [x] Run targeted tests, full tests, lint, typecheck, build, and Browser smoke.

## Verification Steps
- [x] Reproduce each bug before fixing where practical.
- [x] Add targeted tests for route visibility/access-control and progress/curriculum behavior.
- [x] Run `npm.cmd run test`.
- [x] Run `npm.cmd run lint`.
- [x] Run `npm.cmd run typecheck`.
- [x] Run `npm.cmd run build`.
- [x] Browser-check desktop and mobile public routes.
- [x] Browser-check authenticated flows if credentials are approved.
- [x] Verify incomplete courses cannot be published through the API.
- [x] Verify instructor-owned lesson fields can be persisted.
- [x] Verify the instructor curriculum UI can select and save a lesson.

## Review / Results
- Added tested course visibility, course display, and lesson navigation helpers.
- Added schema-backed course detail fields and applied additive database columns.
- Seeded 3 published demo courses with modules/lessons and one approved demo instructor.
- Public draft course access now returns `404`; authenticated admin can preview the same draft.
- Homepage and catalog now read published course data; catalog has mobile filters and better empty state.
- Course detail uses real category, level, language, outcomes, instructor bio/headline, curriculum, duration, and sale price.
- Learner page uses real progress state, previous/next lesson navigation, and a working mark-complete button.
- Instructor curriculum editor renders real modules/lessons and creates modules/lessons through existing APIs.
- Disabled the dead forgot-password link and removed dead footer/social links.
- Fixed stale homepage service-worker caching by removing `/` from the cache and using network-first navigation.
- Remaining lint output: 25 warnings, all non-blocking and mostly pre-existing image/unused cleanup warnings.

## 2026-06-23 Next Slice Review / Results
- Added `getCoursePublishBlockers` with tests for required public course fields and at least one module/lesson.
- Updated course PATCH so `published: true` validates the stored course plus incoming changes before publication.
- Added lesson PATCH for instructor-owned lessons with persisted title, notes, media URLs, duration, and free-preview state.
- Replaced the local-only lesson details panel with a selected lesson editor wired to the real lesson and attachment APIs.
- Added a client course-builder wrapper so the curriculum list and lesson editor stay in sync after saves.
- Added server-rendered publishing requirements to the course info form and a specific toast for publish-blocker API responses.
- Verification passed: targeted tests, full tests, typecheck, lint, build, browser lesson-save smoke, DB restore check, and live publish-gate API smoke.

## 2026-06-23 Remaining Authoring Cleanup

## Implementation Steps
- [x] Add failing tests for module reorder, lesson reorder, and course deletion.
- [x] Implement reorder and delete APIs with instructor ownership checks.
- [x] Wire the instructor curriculum UI to persist module drag reorder and lesson up/down reorder.
- [x] Wire the danger-zone delete course action.
- [x] Clean safe lint warnings.
- [x] Run targeted tests, full tests, lint, typecheck, build, and Browser smoke.

## Verification Steps
- [x] Verify reorder APIs reject invalid course/module membership.
- [x] Verify course deletion calls the owned-course delete path.
- [x] Verify UI can persist a temporary reorder and restore it.
- [x] Verify lint has 0 errors and fewer/no warnings.

## Review / Results
- Added tested module and lesson reorder APIs.
- Added tested course deletion API.
- Persisted module drag reorder and added lesson up/down reorder controls in the curriculum editor.
- Added a two-step course delete danger-zone component.
- Removed the ESLint warning backlog; lint now exits with no ESLint warnings/errors.
- Browser smoke verified lesson reorder persistence and restore, temporary course deletion, and live module reorder/restore API behavior.

## 2026-06-25 Release Readiness Check

## Objective
- Determine whether the current LMS folder is clear to deploy or push to GitHub.

## Scope
- Inspect Git repository state.
- Run the project verification path.
- Check dependency audit status.
- Check obvious secret/GitHub push risks.

## Assumptions
- No deploy or GitHub push should be performed until verification is green and repository/security blockers are resolved.
- The current working folder is intended to be the project root.

## Risks
- This folder currently has no `.git` metadata, so there is no existing GitHub remote or branch state to push.
- `.env` exists and is not ignored by the current `.gitignore`; it contains secret-bearing keys and must not be committed.
- Production build depends on database connectivity during prerendering of `/`.
- `npm audit --audit-level=high` reports high/critical vulnerabilities in deploy-relevant packages.

## Verification Steps
- [x] Checked Git status: failed because the folder is not a Git repository.
- [x] Ran `npm.cmd run verify`: tests, lint, and typecheck passed; build failed once on Prisma database connectivity.
- [x] Retried production build with `NODE_OPTIONS=--max-old-space-size=4096`: build passed.
- [x] Ran a direct Prisma connectivity smoke check: failed with `PrismaClientInitializationError`.
- [x] Ran `npm.cmd audit --audit-level=high`: failed with 22 reported vulnerabilities, including 8 high and 2 critical.
- [x] Checked environment file key names only: `.env` contains secret-bearing keys and `.env.local` contains local-only keys.

## Review / Results
- Not clear to push to GitHub from this folder because it is not a Git repository and `.env` is not protected by `.gitignore`.
- Not clear to deploy because dependency audit has high/critical findings and database connectivity is unstable.
- Build can pass when retried with `NODE_OPTIONS=--max-old-space-size=4096`, but the official `npm.cmd run verify` command did not pass cleanly.

## 2026-06-25 GitHub Initialization Follow-Up

## Objective
- Retry Prisma connectivity, avoid unnecessary ORM migration if healthy, initialize the project as a Git repository, and prepare it for GitHub push without using a Codex-prefixed branch.

## Scope
- Prisma connectivity retry only; no Drizzle migration unless Prisma remains unavailable.
- Git hygiene before first commit.
- Local Git initialization and first commit.
- GitHub remote creation/push only if authenticated tooling is available.

## Assumptions
- Because Prisma connected on retry, the conditional Drizzle migration is out of scope for this session.
- The first branch should be `main`, not a Codex-prefixed branch.
- Secrets must not be committed.

## Risks
- GitHub CLI is installed but not authenticated; the current `GITHUB_TOKEN` environment value is invalid.
- `npm audit --audit-level=high` still reports high/critical dependency advisories; this remains a deployment risk even if the repository is push-ready.

## Verification Steps
- [x] Retried Prisma with direct counts: connected successfully with 8 courses and 12 users in ~5.9s.
- [x] Confirmed no Drizzle migration should be started under the user's conditional instruction.
- [x] Hardened `.gitignore` for `.env`, `.env.*`, `.next`, `*.tsbuildinfo`, `.playwright-mcp`, and coverage output.
- [x] Initialized Git repository on branch `main`.
- [x] Verified ignored secret/build artifacts are excluded by `git check-ignore`.
- [x] Ran secret-pattern scan against non-ignored files; no matches found.
- [x] Ran `$env:NODE_OPTIONS='--max-old-space-size=4096'; npm.cmd run verify`: passed.
- [x] Checked GitHub CLI authentication: blocked because `gh` is not logged in when the invalid token is removed.

## Review / Results
- Local repository initialization is safe to proceed.
- GitHub push cannot be completed from this environment until `gh auth login` is completed or a valid remote/token is provided.
- Follow-up completed on 2026-06-26: removed the invalid `GITHUB_TOKEN` from the command process, confirmed the keyring GitHub login for `Kingsheunn`, created the private GitHub repository `Kingsheunn/LMS`, and pushed branch `main`.

## 2026-06-26 Dependency Audit Remediation

## Objective
- Remove the high/critical dependency-audit deployment blocker.

## Scope
- Update vulnerable direct dependencies and the lockfile.
- Remove unused vulnerable dev tooling where it is not referenced by project scripts/source.
- Avoid broad framework rewrites.
- Verify with audit and project checks.

## Risks
- Dependency updates can introduce API or build behavior changes.
- Next.js pins a nested PostCSS version affected by a moderate advisory, so a targeted npm override is required to clear the full audit.
- Local `.env` contained a weak `BETTER_AUTH_SECRET`; production must use a high-entropy secret of at least 32 characters.
- Neon connectivity is intermittent during static prerendering of `/`.

## Verification Steps
- [x] Ran `npm.cmd audit --audit-level=high` before remediation: high/critical advisories were present.
- [x] Removed unused `@better-auth/cli` dev dependency.
- [x] Updated `next` and `eslint-config-next` to `16.2.9`.
- [x] Updated `better-auth` to `1.6.22`.
- [x] Added `overrides.postcss=8.5.15` to clear Next's nested vulnerable PostCSS version.
- [x] Added `.env.example` with non-secret placeholders and a strong `BETTER_AUTH_SECRET` requirement.
- [x] Ran `npm.cmd audit --audit-level=high`: passed with 0 vulnerabilities.
- [x] Ran `npm.cmd audit`: passed with 0 vulnerabilities.
- [x] Ran full verification until build: tests, lint, and typecheck passed; first build attempt failed due transient Neon connectivity.
- [x] Retried direct Prisma connectivity: passed with 8 courses in ~3.0s.
- [x] Retried `npm.cmd run build` with `NODE_OPTIONS=--max-old-space-size=4096` and a temporary strong `BETTER_AUTH_SECRET`: passed.

## Review / Results
- Dependency audit risk is remediated in `package.json` and `package-lock.json`.
- Production deployment must configure a real high-entropy `BETTER_AUTH_SECRET`; local ignored `.env` was not modified or committed.
- Follow-up completed on 2026-06-26: generated a strong local ignored `.env` `BETTER_AUTH_SECRET`, reran `npm.cmd run build` successfully with `NODE_OPTIONS=--max-old-space-size=4096`, and removed `progress.md` from Git tracking going forward.

## 2026-06-28 API Docs And Project README

## Objective
- Add visitor-accessible Swagger/OpenAPI documentation and rewrite the main README for an interviewer audience.

## Scope
- Add an OpenAPI JSON endpoint for app-owned LMS APIs.
- Add a public Swagger UI page.
- Add a subtle public landing-navbar link to the API docs.
- Replace the default Next.js README with a concise project presentation that includes API docs links.

## Assumptions
- Better Auth's internal catch-all route should not be expanded in the app-owned OpenAPI surface.
- A CDN-hosted Swagger UI asset is acceptable here to avoid adding dependency weight on a disk-constrained machine.
- API docs should distinguish public endpoints from cookie-session protected endpoints.

## Risks
- Manually maintained OpenAPI specs can drift from route handlers.
- External Swagger UI CDN availability affects the visual docs page, while `/api/openapi` remains app-served.
- Public docs must not expose secrets or suggest unsafe unauthenticated access.

## Verification Steps
- [x] Add tests for key OpenAPI paths and protected endpoint security markers.
- [x] Run targeted OpenAPI tests.
- [x] Run `npm.cmd run lint`.
- [x] Run `npm.cmd run typecheck`.
- [x] Run `npm.cmd run test`.
- [x] Run `npm.cmd run build` with the local heap setting.
- [x] Browser-check `/api-docs` and `/api/openapi`.

## Review / Results
- Added a centralized OpenAPI 3.0 document for app-owned LMS APIs.
- Added `/api/openapi` for the JSON document and `/api-docs` for Swagger UI.
- Added a subtle visitor-facing API link to the far-right desktop landing navbar and mobile menu.
- Replaced the default Next.js README with an interviewer-oriented project overview and API docs links.
- Verification passed: targeted OpenAPI tests, full tests, lint, typecheck, production build, HTTP smoke checks, and browser click-through from landing nav to Swagger UI.
- Browser rendered Swagger UI with 0 console errors. One non-blocking browser warning was observed for Swagger CSS preload timing.

## 2026-12-31 Complete the remaining LMS features

User scope: fix the verification report blockers and finish its exposed features with the smallest implementation using the existing stack. Preserve existing accounts, data, and visual design; no broad refactor or new infrastructure.

- [x] Update vulnerable dependencies and verify a clean dependency audit.
- [x] Configure the production auth origin and provision the Stripe test webhook (activation requires deployment).
- [ ] Configure an approved verified email sender and verify recovery/verification delivery.
- [x] Connect password changes, email verification/resend, recovery, and billing history (real email delivery is pending).
- [x] Complete free previews, learner resources, comments, reviews, and wishlists.
- [x] Add authenticated, completion-gated printable certificates.
- [x] Complete thumbnail upload and module rename/delete with owner checks.
- [x] Run access-control and feature regression tests, full tests, lint, typecheck, build, and audit.
- [ ] Verify the actual desktop/mobile interfaces and error/empty/success states.
- [ ] Publish the verified commit, deploy, and exercise the live flows before signoff.

Decisions: use existing UI components and auth-card styling; certificates are printable documents derived from existing enrollment/progress records; billing shows full enrollment history and genuine recent Stripe receipts without inventing historic amounts. Module deletion transactionally unpublishes the course. No live charges. The user selected Gmail; its dedicated app password must be entered locally before SMTP configuration and live delivery verification.

Ownership: root integrates dependencies, providers, release and verification; focused agents own account, learner, and authoring files separately. No agent modifies package manifests, schema, or cloud settings.

Verification baseline: commit `113ba94`; 37 tests in 18 files, lint, typecheck and production build passed. Live sign-in returned `INVALID_ORIGIN`; Stripe signing secret was absent; the full dependency audit reported 29 findings. This checklist is not complete until the new evidence is recorded.

Current source evidence: `npm run verify` passes with 97 tests in 28 files, lint, typecheck and production build, including an isolated CI configuration with no production secrets. Fresh `npm audit` reports zero vulnerabilities. An independent diff review found two defects (password-change sign-out errors and dashboard wishlist initialization); both are fixed and browser-tested. Anti-slop, Ponytail and structural review found no remaining material defect in the scoped diff. Added pinned GitHub Actions verification and a tested incremental source-comment deferral gate; remote CI and branch protection are separate evidence.

Browser evidence: 29 local production-build checks passed. These cover preview privacy, paid-access denial, actual sign-in, saved-course state, comments, reviews, resources, progress, certificates, billing, password changes and sign-out failure/retry, 390/768px settings overflow, module changes and actual Cloudinary upload. Stripe test Checkout creation succeeded; enrollment and duplicate handling used a signed synthetic webhook, not actual Stripe delivery. Disposable QA database records were removed and test checkouts expired. One 1-pixel QA image remains pending Cloudinary cleanup authorization because its connected app needs reauthentication.

Remaining signoff: Gmail SMTP authentication and actual verification/reset delivery, final authenticated desktop/mobile coverage after deployment, hosted Stripe test payment/webhook/enrollment/receipt delivery, and deployment readback for the verified source. No schema migration or real payment was performed.

CI correction: the first hosted run exposed GitHub's all-zero previous SHA on branch creation. The incremental gate now compares new branches against `origin/main`; replay that environment locally and verify the hosted rerun. Invalid nonzero refs still fail rather than silently skipping inspection.
