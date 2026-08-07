# CyberCTF production-readiness audit

**Audit scope:** all tracked application HTML, CSS, browser JavaScript, Express configuration, routes, controllers, middleware, Mongoose models, utilities, seed/configuration files, package metadata, and deployment documentation.

**Baseline:** Node syntax checks pass for every JavaScript file. `npm audit --omit=dev --audit-level=high` reports zero vulnerabilities. There is no automated test suite, and the `public/` directory is empty.

## Executive summary

CyberCTF is a coherent full-stack prototype with a distinctive neo-brutalist scrapbook UI, working authentication flows, challenge solving, hint deductions, leaderboard rendering, and admin CRUD. It is not yet suitable for an internet-facing competition because flag confidentiality, session security, authorization boundaries, abuse controls, transactional scoring, and operational observability are incomplete. The largest architectural gap is that the current schema models only users, questions, and submissions; events, teams, notifications, badges, announcements, and audit records do not exist.

## Bugs and correctness defects

- `Question.safeJSON()` reports `Attempted` when no user is supplied, and the daily-challenge endpoint does not calculate the requesting user's status.
- The frontend creates a new challenge timer interval every time a challenge is reloaded after a submission and never clears the previous interval.
- The leaderboard refresh recursively schedules requests without cancellation or visibility awareness.
- Registration returns an authenticated session before email verification, while no route consistently enforces verification.
- Verification and password-reset codes are generated but are not delivered through email; production users cannot receive them.
- The seed routine automatically creates default credentials when collections are empty; this is unsafe as a production startup behavior.
- Score and solved-question updates are read/modify/write operations. Concurrent submissions can award duplicate points or lose updates.
- The `First Blood` achievement is awarded to the first solve by each user, not the first solve globally for a challenge.
- Challenge points are hard-coded to exactly 100 despite the broader scoring requirements and the admin form not accepting points.
- Submission history stores and displays the submitted flag, including wrong guesses.
- Unknown non-API paths fall back to the landing page, which masks missing assets and makes operational diagnosis harder.

## Security issues

### Critical/high priority

- Challenge flags are stored in plaintext in MongoDB and are returned in the admin question response and rendered in the admin UI. A database read or ordinary admin API compromise reveals every flag.
- Submitted flags are stored in plaintext in `Submission.submittedFlag`; this unnecessarily preserves secrets and enables flag/password-like data leakage.
- JWTs are stored in `localStorage`, making every token readable by JavaScript and therefore vulnerable to token theft if any XSS is introduced.
- There are no refresh tokens, token revocation, session records, logout invalidation, or password-change invalidation.
- OTP endpoints have only the global rate limit. There is no per-account/per-IP OTP attempt counter, lockout, resend cooldown, or one-time-attempt limit.
- CORS uses `origin: process.env.CLIENT_ORIGIN || true` with credentials. The fallback reflects arbitrary origins and is unsafe for a credentialed deployment.
- CSRF protection is absent. Bearer tokens reduce cookie CSRF risk today, but the requested secure-cookie/session architecture will require CSRF protection.
- Uploaded files accept `application/octet-stream` and are served directly from `/uploads` without content inspection, download headers, malware scanning, or authorization. Stored files are not removed when a challenge is deleted.
- Admin attachment URLs and challenge attachment arrays are not validated as safe local URLs, so an administrator can persist `javascript:` or arbitrary external links.
- The global rate limit is not specialized for login, flag submissions, hints, uploads, or password recovery, and no abuse/audit logging exists.

### Medium/low priority

- `sanitizeStrings` HTML-escapes request data before persistence. This corrupts legitimate content, causes double-encoding in the UI, and is not a substitute for output encoding. It also mutates route/query data unnecessarily.
- CSP allows inline styles and Google Fonts; the frontend depends on generated inline styles, so the policy is weaker than it appears.
- Production startup does not validate that `JWT_SECRET`, `MONGO_URI`, and a strict `CLIENT_ORIGIN` are configured.
- Error handling logs full errors without a request/correlation ID or structured audit trail.
- Public profile/session payloads include email unnecessarily.

## UI problems

- Navigation is duplicated across every HTML page, causing inconsistent links and making accessibility/security fixes difficult to apply globally.
- The landing page has no event countdown, featured challenge data, winners, sponsors, FAQ interaction, roadmap, real testimonials, or competition state.
- Challenge descriptions are plain text only; there is no Markdown renderer, syntax highlighting, code block presentation, image support, challenge author, tags, estimated solve time, solve count, first blood, statistics, or writeup lifecycle.
- Dashboard/profile are sparse and do not expose country, institution, charts, heatmap, category completion, current streak detail, badges catalog, or submission history visualization.
- Leaderboard lacks institution, country, first-blood counts, live event state, filtering/sorting controls, and a real animated podium treatment.
- Admin is a single dense view with no navigation, pagination, confirmation design, event/settings/announcement/hint management, ban/reset controls, or audit log.
- Empty/error/loading states are inconsistent and many errors are only toast messages.
- Dark mode has insufficient semantic color tokens; some card/text combinations have poor contrast.

## UX problems

- Problems and most authenticated pages redirect only when a token is absent, not when the server says the session is expired.
- There is no remember-me choice, logout/session-management UI, email-verification status workflow, password-strength feedback, or clear reset flow state.
- Challenge timer is only a client-side session timer and is not tied to an event or server state.
- Hints open and charge immediately on click with no confirmation and no clear score preview.
- Flag submission does not disable the form while pending and provides no attempt cooldown feedback.
- Leaderboard polling is fixed at 12 seconds, even when the tab is hidden or the event is inactive.
- No mobile-specific information hierarchy exists for dense challenge and leaderboard data.

## Database and data-model problems

- Only `User`, `Question`, and `Submission` exist. Required `Team`, `Event`, `Badge`, `Announcement`, `Notification`, session, audit-log, and challenge-instance models are missing.
- No event boundaries, visibility, competition mode, freeze time, or team ownership are modeled.
- No challenge tags, author, estimated time, writeup, hint array, solve statistics, first-blood record, or attachment metadata are modeled.
- Important query indexes are missing for timestamps, score/rank, question creation, and submission history; current indexes do not cover leaderboard and activity access patterns.
- User score is a derived aggregate stored on the user without a ledger or transaction; reset and concurrent writes are difficult to audit/reconcile.
- No unique/atomic constraint prevents duplicate successful solves under concurrent requests.
- Storing raw flags and raw submissions violates data-minimization expectations.
- `getStatuses()` loads every submission for a user and question listing loads every question, with no pagination.
- Rank calculation loads all users and scans in application memory for every authentication/profile payload.

## Performance and reliability issues

- Question listing, admin lists, submissions, and leaderboard are unbounded or fixed large reads; there is no pagination, filtering, or field selection strategy for public endpoints.
- Profile requests perform rank calculation, population, activity query, question count, achievement calculation, and potentially a write.
- Submission solving performs multiple sequential reads/writes and a full solved-question query.
- Leaderboard aggregation and user loading are separate operations with no cache or materialized ranking strategy.
- Uploads are stored on local disk, which is not durable across many container/server deployments.
- No compression, cache headers, graceful shutdown, retry policy, health/readiness distinction, metrics, or monitoring integration is present.

## Duplicate and maintainability issues

- Navbar markup and page shell are repeated across all HTML documents.
- Category and difficulty option lists are duplicated in HTML, client JavaScript, server schema, and admin routes.
- Authentication/session payload construction and rank calculation are tightly coupled to controller code.
- Client rendering uses large template-string functions with repeated escaping/status/tag markup.
- The API is mounted both at `/api` and at the root, creating duplicate route surfaces and inconsistent documentation.
- Configuration is read directly from `process.env` throughout the application rather than through validated configuration.

## Accessibility issues

- Most labels are not associated with controls using `for`/`id`.
- Icon-only theme/sound controls use `title` but lack accessible names and pressed state.
- There is no skip link, landmark labeling strategy, focus-visible styling, modal focus trap, Escape-to-close behavior, or focus restoration.
- Dynamic toasts and challenge results have no `aria-live` regions.
- Leaderboard tables have no responsive alternative and the mobile CSS hides columns without exposing their data elsewhere.
- Decorative animation has no `prefers-reduced-motion` fallback.
- Some text is rendered with low-contrast muted colors, especially in dark mode.
- Images use inconsistent alt text and external avatar URLs create additional loading/privacy concerns.

## Missing validations

- Server-side validation for safe attachment labels/URLs and uploaded file extensions/content.
- Server-side validation for challenge points, tags, author, hint collections, event dates, visibility, and writeups because those fields do not exist.
- Submission validation does not enforce a maximum attempt size/count per user and challenge.
- OTP attempts, resend frequency, reset-session binding, and password reuse are not validated.
- Profile avatar validation is syntactic only and does not enforce an allowlist or safe image source.
- Admin question update validation does not validate every mutable field that the controller can accept.
- Environment configuration is not validated at startup.

## Missing product capabilities

Email delivery, refresh sessions, Google/GitHub OAuth, teams/invites/chat, events, competition freeze, challenge visibility, Docker instances, writeups, announcements, notifications, search, server-side filtering/sorting/pagination, badges catalog, analytics, audit logs, ban management, maintenance mode, live updates, and automated tests are not implemented.

## Recommended implementation order

1. Protect secrets and scoring: hash flags/submissions, remove admin flag leakage, make solve awarding atomic, add submission abuse controls.
2. Harden sessions/configuration: strict environment validation, secure refresh sessions, cookie/CSRF strategy, verification enforcement, OTP controls, focused rate limits.
3. Establish API contracts: versioned REST responses, pagination/filtering/sorting, consistent errors, schemas, indexes, and tests.
4. Add competition domain models: events, teams, announcements, notifications, badges, audit logs, challenge metadata, and visibility rules.
5. Improve frontend foundations: shared shell/components, Markdown safely rendered, accessible modal/toast/loading primitives, responsive tables, and event-aware state.
6. Add operations: compression/cache, durable object storage, health/readiness, graceful shutdown, structured logs, metrics, backups, and deployment automation.
7. Expand verification: API integration tests, scoring/concurrency tests, auth/authorization tests, upload tests, and browser smoke tests.
