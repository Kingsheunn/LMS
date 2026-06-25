# LMS Product Design Audit

Date: 2026-06-18

## Scope
- Public landing page
- Public catalog
- Authentication entry points
- Public course detail by direct URL
- Mobile landing/catalog
- Source-backed review of protected learner, instructor, and admin surfaces

## Evidence Captured
- `01-home-desktop.png`
- `02-courses-empty-desktop.png`
- `03-sign-in-desktop.png`
- `04-signup-instructor-desktop.png`
- `05-dashboard-unauth-redirect.png`
- `06-home-mobile.png`
- `07-courses-empty-mobile.png`
- `08-unpublished-course-detail-public.png`

## Step Health
1. Home desktop: visually strong, but uses mock course/instructor content and has several dead/footer anchor links.
2. Catalog desktop: functional shell, but empty with no useful recovery path; database has zero published courses.
3. Sign-in desktop: visually coherent, but forgot-password is a dead `#` link.
4. Instructor signup desktop: role selector works visually, but does not explain approval requirements or next steps.
5. Dashboard unauthenticated: redirects to sign-in as expected.
6. Home mobile: readable and responsive, but mobile menu button has no accessible name in the DOM and the first viewport does not reveal the product's real catalog state.
7. Catalog mobile: sparse empty state; category filters are hidden with no mobile filter entry point.
8. Unpublished course detail by direct URL: high-risk issue. Unpublished database courses render publicly and look enrollable/free.

## High-Priority Findings
- Unpublished courses are publicly reachable at `/course/[id]`.
  Evidence: `08-unpublished-course-detail-public.png`; source: `app/course/[id]/page.tsx` fetches by `id` only and does not check `published`.
- Public catalog is empty while homepage advertises static featured courses.
  Evidence: `01-home-desktop.png`, `02-courses-empty-desktop.png`; API `/api/courses` returned `Count: 0`; source: homepage reads `lib/landing-constants.ts`, catalog reads published database courses.
- Course detail contains hard-coded trust/content data.
  Evidence: `08-unpublished-course-detail-public.png`; source hard-codes category, instructor, learning outcomes, bestseller, language, update date, and instructor metrics.
- Learner player is mostly simulated.
  Source: `components/player/video-player.tsx`, `app/learn/[courseId]/[lessonId]/page.tsx`; controls do not control real media, progress is hard-coded, previous/next and mark-complete are not wired.
- Instructor curriculum builder is mock/local state only.
  Source: `components/instructor/course-builder/curriculum-editor.tsx`; modules/lessons are seeded client-side and edit/delete/add actions are not persisted.

## UI / UX Findings
- Empty catalog state should explain why there are no courses and offer recovery actions.
- Mobile catalog needs a filter drawer/sheet or visible category filter control.
- Global back icon and landing mobile menu button need accessible labels.
- Non-landing global nav hides public navigation when signed out, leaving only logo/theme/back; public users need a clearer route back to catalog/home.
- Sign-in forgot-password link is visible but not implemented.
- Instructor signup needs approval-state expectation setting before submission.
- Footer/social/support links that point to `#` should be hidden until real destinations exist or replaced with implemented pages.
- Course cards use placeholder metrics (`0` rating, `0` students, `0h`) when real data is missing; this damages trust.

## Accessibility Risks Visible From Screenshots / DOM
- Icon-only buttons without accessible names are present.
- Mobile catalog has no filter access because the desktop aside is hidden.
- Empty states rely on low-information centered text, with no heading or action.
- Screenshots cannot prove keyboard order, focus states, or color contrast compliance; those need targeted accessibility testing.

## Recommended Roadmap
1. Fix course visibility and publication workflow before improving visual polish.
2. Replace static landing courses with real published-course data or clearly label it as marketing content with working destination links.
3. Implement useful catalog empty/loading/error states and mobile filters.
4. Replace course-detail mock content with schema-backed data or remove claims until real fields exist.
5. Wire learner-player progress, previous/next navigation, and lesson completion.
6. Persist instructor curriculum editing and remove mock modules from production flows.
7. Complete auth support paths: forgot password, instructor approval messaging, email verification/resend if required.
8. Add accessibility pass for icon names, focus states, keyboard navigation, and contrast.

## Verification
- Browser opened `http://localhost:3001`.
- Saved screenshots are non-empty.
- `/api/courses` returned zero published courses.
- Browser console logs contained no warnings/errors in captured states.
- Public direct URL access to an unpublished course detail was reproduced.
