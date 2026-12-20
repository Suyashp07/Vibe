# Vibe by Swaniki — Project Audit and Remediation Plan

**Audit date:** 25 November 2026

**Repository:** `/Users/suyashpandey/.gemini/antigravity-ide/scratch/vibe-by-swaniki`

**Production URL reviewed:** [https://vibe.swaniki.com/](https://vibe.swaniki.com/)

**Audit type:** Read-only source, configuration, database-policy, artifact, and public-page review

**Application changes made by this audit:** None

---

## 1. Executive summary

The project is a feature-rich Next.js event platform, but it has grown into a tightly coupled client/server monolith. The reported slowness is consistent with the architecture: the public homepage waits for client hydration, fetches the event collection through a large browser store, filters it in the browser, and renders every result without pagination. A first-session splash, duplicated poster layers, global providers, continuous animation loops, and broad service-worker caching add further work.

The more urgent issue is security. Several public API routes use the Supabase service-role key without verifying the caller. In the reviewed source, this allows high-impact operations such as event deletion, arbitrary profile updates, profile deletion, role assignment during OTP verification, RSVP changes, email dispatch, and AI-assisted event creation. Database RLS policies also publicly expose RSVP/profile data and contain an event-deletion policy whose `OR true` makes it effectively unrestricted.

These are source-confirmed design defects, not merely theoretical performance concerns. They were **not** exploited against production. The deployed application may differ from the local checkout, so the first operational step should be to compare the deployed revision and review logs, not to perform destructive tests.

### Recommended order of work

1. **Contain immediately:** protect or disable unauthenticated privileged routes, remove client-trusted authorization, correct dangerous RLS policies, and make webhook verification fail closed.
2. **Stabilize data and privacy:** make RSVP writes transactional, enforce capacity and ownership, remove public PII exposure, fix management-token authorization, and make OTP durable and rate-limited.
3. **Improve performance:** move discovery queries to the server, paginate results, reduce the homepage client bundle, simplify startup animation, and deduplicate image requests.
4. **Restructure safely:** split the store/auth/API layers, separate the WhatsApp bridge, establish canonical migrations, and add tests and CI.
5. **Clean up last:** remove verified dead files and generated artifacts only after reference and database checks.

A folder rename alone will not solve the problem. The main work is establishing explicit trust boundaries and moving data-intensive work out of the browser.

---

## 2. Scope, methodology, and limitations

### Reviewed

- Tracked repository structure and generated-artifact inventory.
- Next.js configuration, TypeScript configuration, dependency manifests, lockfile presence, environment-variable names, and ignore rules.
- Frontend rendering, data-fetching, component, animation, image, PWA, telemetry, and location flows.
- API route handlers, authentication helpers, communication adapters, AI integrations, email, poster processing, and Telegram/WhatsApp code.
- Supabase base schema, admin schema, communication schemas, and migrations.
- Public production homepage HTML retrieved through a read-only fetch.
- Official Next.js security advisories and the official Gemini SDK repository.

### Not performed

- No application source was modified.
- No database migration, deployment, commit, cleanup, or production write was performed.
- No live exploit, account takeover, deletion, email flood, SSRF, or authorization-bypass test was performed.
- No real environment values were needed or included. `.env.local` was not read, printed, or copied into this report.
- Interactive browser inspection was denied by the user, so no screenshots, console logs, responsive checks, or network waterfall were captured.
- Mobile and desktop PageSpeed requests returned HTTP 429. No Lighthouse score, Core Web Vitals value, bundle measurement, or field performance result is claimed.
- The local checkout may not be identical to the deployed production build.
- This was not a formal penetration test, legal/privacy certification, or exhaustive dependency CVE audit.

### Evidence conventions

- **Confirmed:** directly observed in source, configuration, schema, repository metadata, or retrieved public HTML.
- **Likely:** strongly supported by code structure, but runtime impact still needs profiling.
- **Verify:** plausible or dependent on deployment/database state and should be checked before action.

Severity and priority in this report mean:

| Label | Meaning |
|---|---|
| **P0 / Critical** | Immediate risk of unauthorized privileged action, broad data exposure, or major account/data compromise. Contain before further feature work. |
| **P1 / High** | Serious integrity, privacy, abuse, or reliability defect. Fix before the next production release. |
| **P2 / Medium** | Significant maintainability or performance problem. Address in a planned refactor. |
| **P3 / Low** | Hygiene, documentation, or quality issue with limited direct impact. |

---

## 3. Verified repository metrics

| Metric | Result |
|---|---:|
| Tracked files | 309 |
| TypeScript/TSX files under `src` | 189 |
| Total lines in those TypeScript/TSX files | 64,874 |
| API `route.ts` files | 43 |
| Files containing `'use client'` | 99 |
| Files importing `@/lib/store` | 40 |
| `src` disk usage | approximately 3.1 MB |
| `public` disk usage | approximately 8.6 MB |
| `scripts` disk usage | approximately 124 KB |
| `supabase` disk usage | approximately 64 KB |
| Ignored `.next` disk usage | approximately 725 MB |
| Ignored `node_modules` disk usage | approximately 380 MB |
| `dist` disk usage | approximately 36 KB |
| Tracked `src.zip` size | 739,615 bytes, approximately 722 KB |

### Largest TypeScript/TSX files

| Lines | File |
|---:|---|
| 2,730 | `src/lib/store.ts` |
| 2,220 | `src/app/vibes/page.tsx` |
| 2,095 | `src/components/wizard/EventWizard.tsx` |
| 1,754 | `src/components/events/SingleStepCreateForm.tsx` |
| 1,712 | `src/lib/auth.ts` |
| 1,673 | `src/lib/ai/eventExtractor.ts` |
| 1,492 | `src/app/organizer/check-in/page.tsx` |
| 1,182 | `src/app/profile/page.tsx` |
| 1,169 | `src/app/manage/[token]/page.tsx` |
| 1,068 | `src/app/api/whatsapp/webhook/route.ts` |
| 1,017 | `src/components/vibe/splash.tsx` |
| 954 | `src/lib/email.ts` |
| 921 | `src/components/walkthrough/ProductWalkthrough.tsx` |
| 903 | `src/components/templates/EventTemplateView.tsx` |
| 893 | `src/components/vibes/QuickJoinModal.tsx` |
| 863 | `src/components/admin/DetailInspector.tsx` |
| 859 | `src/lib/defaultVibes.ts` |
| 820 | `src/app/api/og/[slug]/route.tsx` |
| 813 | `src/components/common/Navbar.tsx` |
| 766 | `src/app/api/telegram/webhook/route.ts` |

Line count is not itself a defect. It becomes important when one file mixes unrelated responsibilities, crosses client/server boundaries, or is imported throughout the application.

### Working-tree state

At the start and end of the source review, the only pre-existing application modification was:

```text
 M src/app/vibes/page.tsx
```

That change was preserved. This audit adds only `docs/PROJECT_AUDIT.md`.

---

## 4. Current architecture and file map

### 4.1 Root layout

```text
vibe-by-swaniki/
├── src/
│   ├── app/                 # Next.js routes, pages, layouts, and API handlers
│   ├── components/          # Shared and feature UI components
│   ├── data/                # Local/sample data
│   ├── hooks/               # Shared React hooks
│   ├── lib/                 # Auth, store, AI, email, telemetry, integrations
│   └── types/               # Shared TypeScript types
├── public/                  # Icons, posters, static assets, manifest, sw.js
├── scripts/                 # WhatsApp bridge and operational scripts
├── supabase/                # Base/admin schemas and migrations
├── dist/                    # Compiled WhatsApp bridge artifact
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── next.config.mjs
├── tsconfig.json
├── tsconfig.scripts.json
├── tailwind.config.ts
├── .env.example
└── src.zip                  # Tracked source archive
```

### 4.2 Frontend routes

`src/app` contains public discovery, event detail, passes, profile, dashboard, creation flows, admin, organizer check-in, communication, legal pages, and a vertical `/vibes` experience.

Important routes include:

- `src/app/page.tsx` — client-rendered public landing page.
- `src/app/[slug]/` — public event detail.
- `src/app/vibes/page.tsx` — large client feed combining discovery, RSVP, comments, likes, authentication, and modals.
- `src/app/create/` and `src/app/create/ai/` — event creation.
- `src/app/manage/[token]/` — host event management.
- `src/app/organizer/check-in/` — check-in console.
- `src/app/admin/` — admin and curator screens.
- `src/app/profile/` and `src/app/dashboard/` — account and organizer areas.

### 4.3 Backend surface

`src/app/api` contains 43 route handlers across:

- `admin/`
- `ai/`
- `auth/`
- `communication/`
- `email/`
- `events/`
- `image-proxy/`
- `manage/`
- `og/`
- `profile/`
- `qr/`
- `rsvps/`
- `telegram/`
- `telemetry/`
- `whatsapp/`

Business logic is not consistently separated from HTTP handlers. Many handlers instantiate a service-role Supabase client directly, parse request bodies inline, apply authorization inconsistently, and perform database, storage, email, or AI work in the same function.

### 4.4 Main request flows

#### Public discovery

```text
Client homepage
  → hydration
  → WhatsOnFeed effect
  → getPublicEvents() from localStorage-backed store
  → syncEventsWithSupabase()
  → GET /api/events/list?t=<timestamp>
  → service-role Supabase query
  → full event collection
  → localStorage write
  → browser-side filtering/search/date/category logic
  → all matching EventCards
```

Evidence: `src/app/page.tsx`, `src/components/events/WhatsOnFeed.tsx:243-252`, and `src/lib/store.ts:1469`.

#### RSVP creation

```text
Browser form
  → POST /api/rsvps/create
  → service-role database insert
  → optional notification work
```

The route is public and, in the reviewed source, performs event resolution, RSVP numbering, and insertion without a consistent verified-owner/authentication gate.

#### Authentication and authorization

```text
Custom OTP flow
  → profile upsert with role
  → client-readable identity/role cookies
  → client auth state and UI admin checks
  → some server routes consult profiles.role or cookies
```

This mixes authentication, profile synchronization, local/demo sessions, role assignment, and UI state in `src/lib/auth.ts`.

#### Communication

Two generations of messaging APIs coexist:

- `communication/messages` and `communication/announcements`
- `communication/conversations` and nested conversation/message routes

Participant verification differs between them, and some paths fall back to client-provided identity fields.

#### WhatsApp bridge

`scripts/whatsapp-bridge.ts` is a standalone Baileys HTTP service, but it shares the web project's dependency manifest and compiles into `dist/`. It is not isolated as its own deployable package.

---

## 5. Critical security and data-protection findings

## SEC-01 — Public privileged API routes use service-role access without caller authorization

**Priority:** P0 / Critical
**Status:** Confirmed in source; not tested against production

The Supabase service-role key bypasses RLS. Any route using it must authenticate the caller and authorize the specific operation. Multiple reviewed routes do not.

| Route | Source-confirmed concern | Potential impact |
|---|---|---|
| `src/app/api/events/delete/route.ts` | Public POST deletes an event by caller-supplied identifier without verified ownership/admin authorization. | Arbitrary event deletion and data loss. |
| `src/app/api/profile/update/route.ts` | Public POST accepts profile identity, email, role, and avatar data; upserts profiles and can update auth metadata. | Profile takeover, impersonation, privilege escalation. |
| `src/app/api/profile/delete/route.ts` | Public POST requires user ID/email plus the word `DELETE`, but does not prove caller ownership. | Arbitrary account/profile deletion and related RSVP deletion. |
| `src/app/api/auth/verify-otp/route.ts` | OTP verification can assign a caller-requested role and upsert a profile. | `super_admin` role escalation if the flow can be driven by the caller. |
| `src/app/api/email/route.ts` | Public email dispatch accepts recipient and message/event data. | Provider quota/reputation abuse, phishing/spam through project credentials. |
| `src/app/api/events/ai-create/route.ts` | Public AI event creation uses service-role database/storage access and trusts organizer identity. | Paid AI abuse, storage abuse, unauthorized public event creation. |
| `src/app/api/rsvps/update-status/route.ts` | Public status update without host/admin authorization. | Unauthorized RSVP approval/rejection/status changes. |
| `src/app/api/rsvps/verify/route.ts` | Public lookup/check-in path can reach attendance mutation without host authentication. | Unauthorized ticket lookup and check-in changes. |

### Required fix

1. Add one shared server authentication layer based on verified Supabase sessions, signed server session tokens, or another strongly verified identity mechanism.
2. Add operation-specific authorization: owner, event organizer, curator, admin, or superadmin.
3. Never accept `role`, `userId`, `organizerId`, or ownership claims from the request as proof of authority.
4. Make route handlers thin: authenticate → authorize → validate → call a service → return a minimal DTO.
5. Return `401` for missing identity and `403` for insufficient permission. Fail closed when configuration is missing.
6. Add integration tests that call every mutating route as anonymous, guest, organizer-other, organizer-owner, curator, and admin.
7. Temporarily disable affected routes at the edge or in code until tests pass.

---

## SEC-02 — Client-controlled cookies and metadata are treated as identity or authority

**Priority:** P0 / Critical
**Status:** Confirmed in source

`src/lib/auth.ts` writes readable cookies such as `vibe_auth_role` and `vibe_auth_email`. `src/lib/communication/auth.ts` accepts identity from unsigned `vibe_auth_user`/`vibe_auth_email` cookies. Several UI and server checks trust roles from local state, metadata, cookies, or `profiles.role`.

The admin route prefix is not a security boundary:

- `next.config.mjs:64` reads `NEXT_PUBLIC_ADMIN_ROUTE_PREFIX` or `control-99f`.
- `src/middleware.ts:116-117` hardcodes `/control-99f` and `/control-99f/:path*`.
- A `NEXT_PUBLIC_*` value is available to the browser and is not secret.

Consequences:

- A user can edit client-readable identity data.
- Changing the environment prefix can create rewrite/middleware mismatches.
- Obscuring the admin URL does not authorize access.
- Client-side admin checks are useful for UX only, not security.

### Required fix

- Use Supabase Auth sessions as the identity source.
- Resolve roles from a server-controlled table or signed claims with a server-side check.
- Treat cookies set by JavaScript as untrusted unless cryptographically signed and validated.
- Remove role/ownership decisions from client input and local/demo profile data in production.
- Keep admin UI gating, but independently enforce authorization in every admin API and server page.
- Make the route prefix purely cosmetic; protect `/admin` itself regardless of rewrite.

---

## SEC-03 — RLS policies expose PII and allow destructive/public writes

**Priority:** P0 / Critical
**Status:** Confirmed in SQL source

Key examples:

```sql
-- supabase/schema.sql:149
CREATE POLICY "Organizers can delete their own events"
ON public.events FOR DELETE
USING (auth.uid() = organizer_id OR organizer_id IS NULL OR true);
```

`OR true` makes the policy effectively public.

```sql
-- supabase/schema.sql:154
CREATE POLICY "RSVPs viewable by everyone"
ON public.rsvps FOR SELECT
USING (true);
```

Other broad policies include:

- Public profile reads, including profile contact/demographic fields.
- Public event inserts.
- Public RSVP inserts.
- Public poll updates.
- Public comment/like writes and public like deletion.
- Public event-message reads and inserts.
- Public announcement reads and inserts.
- Public conversation/message reads and writes in the communication migration.
- Public storage upload policies for covers and organizer logos.

### Required fix

1. Take a database backup/export before policy changes.
2. Replace `OR true` and broad `USING (true)` policies with explicit participant/owner/admin predicates.
3. Split public profile data from private profile data using views, column privileges, or separate tables.
4. Restrict RSVP reads to the guest, event organizer, and authorized staff.
5. Restrict event, RSVP, message, announcement, comment, like, poll, and storage writes to verified actors.
6. Keep privileged service operations in server-only code with audited authorization.
7. Add RLS integration tests using anon, authenticated guest, organizer, other organizer, curator, admin, and service-role clients.

---

## SEC-04 — Public endpoints disclose RSVP, profile, private-event, and message data

**Priority:** P0 / Critical
**Status:** Confirmed in source

Examples:

- `src/app/api/rsvps/list/route.ts` uses service-role access and can return full RSVP rows, including name, email, phone, and custom responses. Without a restrictive filter, it can return the table broadly.
- `src/app/api/events/list/route.ts` accepts `organizer_id` and `include_private=true` from the caller and returns organizer email with event data.
- `src/app/api/events/by-slug/route.ts` can return private events by slug; slugs are identifiers, not secure invite tokens.
- `src/app/api/communication/messages/route.ts` can return messages without a sufficient participant check.
- `src/app/api/telemetry/heartbeat/route.ts` exposes analytics through an unauthenticated GET.

### Required fix

- Require authorization before using service-role reads of private data.
- Return purpose-built DTOs, not `select('*')` on sensitive tables.
- Do not accept a privacy-bypass flag from public callers.
- Use opaque, expiring, revocable invitation/manage tokens where link-based access is required.
- Paginate and bound all list queries.
- Add response-shape tests that fail if email, phone, private responses, or private event fields appear in public responses.

---

## SEC-05 — Event management token falls back to public ID/slug

**Priority:** P0 / Critical
**Status:** Confirmed in source

`src/app/api/manage/[token]/route.ts` first checks `theme.manage_token`, but then falls back to finding an event by public `id` or `slug`. Management actions include RSVP approval, registration settings, capacity changes, and check-in.

### Required fix

- If a route requires a management token, accept only a valid, constant-time compared, expiring token.
- Remove ID/slug fallback from privileged management routes.
- Separate public event reads from host management APIs.
- Support token rotation and revocation.
- Return `404` or `403` without revealing whether a private event exists.

---

## SEC-06 — OTP design is predictable, non-durable, and insufficiently rate-limited

**Priority:** P0 / Critical
**Status:** Confirmed in source

`src/lib/otpService.ts`:

- Generates a four-digit code with `Math.random()` at line 78.
- Stores state in an in-memory global `Map`, which is not shared reliably across serverless instances.
- Uses a hardcoded fallback signing secret at line 28.
- Has a five-attempt memory-store control, but the signed-token fallback lacks a comparable durable attempt counter.
- Has no route-level IP/email throttling or bot challenge.

`src/app/api/auth/send-otp/route.ts` is public and accepts arbitrary purpose/payload data. `src/app/api/auth/check-email/route.ts` supports account enumeration and uses `listUsers`.

### Required fix

- Prefer a mature identity provider or a durable OTP store with expiry, attempt limits, one-time use, and resend cooldowns.
- Generate codes using a cryptographically secure RNG if a custom flow remains.
- Use a dedicated high-entropy server-only secret, never a public anon key or source fallback.
- Rate-limit by IP, email, device/session, and purpose.
- Use generic responses to reduce account enumeration.
- Remove role assignment from the OTP payload; assign roles only through authorized server logic.
- Do not return server-generated authentication links to an unverified client.
- Replace `listUsers({ perPage: 1000 })` with indexed lookups or provider-supported pagination; 1,000 is not a complete user directory.

---

## SEC-07 — Server-side URL fetching creates SSRF exposure

**Priority:** P0 / Critical
**Status:** Confirmed in source; reachability of internal services not tested

Affected areas include:

- `src/app/api/image-proxy/route.ts:17` checks only that a URL starts with `http`, then fetches it.
- `src/lib/aggregation/crawler.ts` fetches supplied URLs, follows redirects, and falls back to a reader proxy.
- `src/app/api/ai/extract/route.ts` accepts URLs for crawling.
- `src/lib/posters/processPoster.ts` downloads poster source URLs.
- AI creation/import routes can feed URLs into these paths.

Missing controls include a hostname allowlist, private/link-local address blocking, redirect revalidation, strict content-type validation, and response-size limits. The poster processor has good byte/time limits, but its source URL is still unrestricted.

### Required fix

- Centralize outbound URL validation.
- Allow only required HTTPS hosts and ports.
- Resolve DNS and reject loopback, private, link-local, multicast, and cloud-metadata addresses; re-check every redirect.
- Prevent DNS rebinding by connecting to the validated address where practical.
- Enforce timeouts, streaming byte caps, MIME checks, and image decoding limits.
- Keep arbitrary crawling and image proxying off public routes unless authenticated, authorized, and rate-limited.
- Use an isolated egress proxy with network-level restrictions for untrusted fetches.

---

## SEC-08 — Webhook verification fails open and bridge secrets have source fallbacks

**Priority:** P0 / Critical
**Status:** Confirmed in source

```ts
// telegramAdapter.ts:547
if (!expectedSecret) return true;

// whatsappAdapter.ts:248
if (!expectedSecret) return true;
```

The WhatsApp webhook route and bridge also contain hardcoded fallback secrets. A missing environment value therefore disables verification instead of rejecting requests.

### Required fix

- Fail closed if the expected secret is absent or malformed.
- Use distinct, high-entropy secrets for Telegram, WhatsApp bridge authentication, and WhatsApp webhook verification.
- Verify signatures/secret headers before parsing or processing payloads.
- Add replay protection where the provider supports event IDs/timestamps.
- Rate-limit webhook ingestion and validate payload schemas.
- Rotate any secret that has been deployed with the source fallback.

---

## SEC-09 — RSVP creation has correctness, race, and authorization defects

**Priority:** P1 / High
**Status:** Confirmed in source

`src/app/api/rsvps/create/route.ts`:

- Is public and uses service-role insertion.
- Accepts caller-selected status and pass serial.
- Falls back to the first event in the database when event resolution fails; see lines 97-99.
- Computes a sequential pass number using a count followed by an insert, which is race-prone.
- Does not atomically enforce capacity or deduplicate concurrent registrations.
- Lacks bot protection and route-level throttling.

### Required fix

- Never attach an RSVP to an arbitrary fallback event. Return a validation error.
- Resolve the event explicitly and verify registration is open.
- Generate pass serials server-side.
- Perform insert, numbering, capacity checks, and deduplication in a database transaction or security-definer function with appropriate locking.
- Define whether guest RSVP requires authentication, a signed invitation, or verified email ownership.
- Add unique constraints and idempotency keys.
- Test simultaneous requests at capacity and duplicate registrations.

---

## SEC-10 — Communication participant checks rely on client identity and weak RSVP matching

**Priority:** P1 / High
**Status:** Confirmed in source

The newer conversation routes use `verifyCommunicationSession`, but unauthenticated callers can still provide `guestId` and `guestEmail`. Nested message routes use patterns such as:

```text
session?.userId || clientRequesterId
session?.userId || senderId
```

Without a session, client-provided IDs can satisfy participant checks. One fallback accepts any non-cancelled RSVP for the event rather than proving the caller owns that RSVP. The older messaging and announcement routes are broader still.

### Required fix

- Require a verified guest session or authenticated user for private conversations.
- Derive participant identity server-side; do not accept sender IDs from the body as authority.
- Prove RSVP ownership using an opaque guest credential or authenticated account linkage.
- Authorize every conversation read, message read, message send, and announcement action.
- Consolidate the two messaging APIs into one service and policy model.
- Remove sample-event imports from server routes.

---

## SEC-11 — Ticket hash is not a strong authenticator

**Priority:** P1 / High
**Status:** Confirmed in source

`src/lib/ticketSecurity.ts:10` uses `NEXT_PUBLIC_TICKET_SALT` or a hardcoded fallback. A `NEXT_PUBLIC_*` salt is public by design. The custom hash is truncated and should not be treated as a secret-based ticket signature.

### Required fix

- Use a server-only secret and a standard HMAC construction if signed tickets are required.
- Include event ID, RSVP ID, pass serial, expiry, and a version in the signed payload.
- Compare signatures in constant time.
- Treat QR content as an identifier, not authorization by itself.
- Require authenticated/authorized host check-in and record an audit trail.

---

## SEC-12 — Image optimizer and proxy configuration broaden outbound fetch access

**Priority:** P1 / High
**Status:** Confirmed in configuration

`next.config.mjs` lists specific image hosts, then ends the allowlist with:

```js
{ protocol: 'https', hostname: '**' },
{ protocol: 'http', hostname: '**' }
```

The catch-all entries negate the earlier restrictions. SVG optimization is also enabled with `dangerouslyAllowSVG: true`.

### Required fix

- Remove wildcard HTTP/HTTPS host patterns.
- Allow only Supabase project hosts and required asset domains.
- Prefer serving trusted poster variants from owned storage.
- Disable remote SVG unless strictly required; if required, restrict hosts and preserve a restrictive CSP.
- Monitor optimizer usage and response sizes.
- Review the resolved transitive `sharp` version against current security guidance.

---

## 6. Backend, API, and integration findings

## BE-01 — Inconsistent route security model

**Priority:** P1 / High

The API has no single enforced convention for authentication, authorization, validation, error handling, rate limiting, and auditing. Some admin routes use staff-session helpers; many public routes use service-role access directly. This makes it easy to add a dangerous endpoint by copying the wrong pattern.

**Solution:** create shared route wrappers and OpenAPI/Zod schemas. Make privileged-client creation server-only and visibly separated from public request handling.

---

## BE-02 — List endpoints fetch and filter excessive data

**Priority:** P2 / Medium

`src/app/api/events/list/route.ts` selects all event columns plus organizer email, then applies some past/approval filtering in application code. It has no pagination or effective query bound. Similar patterns exist for RSVP and communication lists.

**Solution:** filter in SQL, select explicit public DTO columns, use keyset pagination, cap page size, and add indexes for the actual discovery queries.

---

## BE-03 — Client store is also a server dependency

**Priority:** P2 / Medium

`src/lib/store.ts` is approximately 2,730 lines and is imported by 40 files. It mixes sample data, browser storage, Supabase access, formatting helpers, sync logic, and domain operations. Server code such as `src/app/sitemap.ts` and a communication route imports it.

This creates bundle coupling, testing difficulty, and accidental server/client boundary crossings.

**Solution:** split it into pure types/utilities, server repositories/services, and narrow client query/cache modules.

---

## BE-04 — Direct browser writes depend on broad RLS

**Priority:** P1 / High

`saveEvent()` in the store performs a Supabase upsert with `onConflict: 'slug'`. Tightening RLS without moving privileged operations server-side could break existing UI flows.

**Solution:** move ownership-sensitive writes to authorized server services, then tighten RLS. Keep only explicitly safe anon operations, such as a carefully constrained public RSVP insert if that product requirement remains.

---

## BE-05 — Error handling can report success when persistence failed

**Priority:** P1 / High

`deleteEvent()` in the store can return `true` when the remote operation fails. Poster processing can warn about storage upload failure but still return public URLs or mark processing complete.

**Solution:** define success only after required persistence succeeds. Return typed failures, log correlation IDs, and expose a retryable state to the UI.

---

## BE-06 — Request handlers perform long-running or sequential work

**Priority:** P2 / Medium

Examples include:

- Sequential announcement email batches inside request handlers.
- Telegram and WhatsApp webhook controllers with 766 and 1,068 lines respectively.
- Poster background work started directly from request paths.
- Multiple sequential AI model attempts.

**Solution:** acknowledge webhooks quickly, validate and enqueue work durably, process it in workers, and make retries idempotent.

---

## BE-07 — Telemetry is synthetic and process-local

**Priority:** P2 / Medium

`src/lib/telemetry.ts` uses global in-memory state, seeds fake cumulative activity, supplies synthetic page hits/hourly data when real data is absent, and reports at least one active visitor. The public heartbeat accepts arbitrary session/path/email values, and GET exposes analytics without admin authorization.

This can mislead product decisions and is unreliable in serverless deployments.

**Solution:** use a real analytics pipeline or durable event store. Clearly separate demo data from production data. Protect analytics reads and minimize personal data.

---

## BE-08 — Email simulation can look like successful delivery

**Priority:** P1 / High

`src/lib/email.ts:142` returns:

```ts
return { success: true, simulated: true };
```

If callers ignore `simulated`, an OTP or notification flow can appear successful even though no email was sent. Recipient addresses and message IDs are also logged.

**Solution:** return a discriminated result such as `sent | simulated | failed`, propagate it to callers, fail OTP flows when delivery is unavailable, redact personal data from logs, and add provider delivery monitoring.

---

## BE-09 — Environment configuration is incomplete or inconsistent

**Priority:** P2 / Medium

Confirmed source-consumed variables missing from `.env.example` include:

- `ADMIN_EMAILS`
- `NEXT_PUBLIC_ADMIN_ROUTE_PREFIX`
- `NEXT_PUBLIC_TICKET_SALT`
- `SMTP_USER`
- `SMTP_PASS`
- `GOOGLE_GENERATIVE_AI_API_KEY` alias

The admin rewrite prefix and middleware matcher can diverge. Webhook secrets have unsafe fallbacks. The ticket salt uses a public variable name.

**Solution:** create one validated server environment schema, document every variable and scope, remove aliases/fallbacks where possible, and add a startup check that rejects insecure production configuration.

---

## BE-10 — WhatsApp bridge is coupled to the web runtime

**Priority:** P2 / Medium

The bridge uses Baileys, has its own HTTP API and session directory, and compiles to `dist/`, but it shares web dependencies and scripts. The bridge has a hardcoded default secret and permissive CORS, with public status/QR endpoints.

**Solution:** move it to a separate package/deployment with its own lockfile, dependencies, process manager, secrets, authentication, CORS policy, and health checks. Never expose the QR endpoint publicly.

---

## 7. Supabase schema and RLS review

### Current strengths

- The newer `event-posters` bucket has size and MIME restrictions.
- Poster writes in `20261106_event_poster_fields.sql` are restricted to the service role.
- Poster processing includes a 15 MB limit, timeout, streaming byte guard, Sharp metadata/stat checks, retry/backoff, and idempotency hashing.
- Strict TypeScript is enabled for the main application.
- Supabase SSR is present, although custom client-side identity flows undermine a consistent session model.

### Structural problems

1. **No single canonical migration history.** `schema.sql`, `admin_schema.sql`, `comments_likes_schema.sql`, `communication_schema.sql`, and dated migrations overlap.
2. **Production fields are not all represented in the base schema.** Code and later migrations depend on a combined state that is difficult to reproduce.
3. **RLS does not protect service-role routes.** Once a route uses the service-role key, database policies are bypassed.
4. **Role assignment trusts user metadata.** The signup trigger uses a metadata role with an organizer default.
5. **Public and private profile data are not separated.** City, gender, DOB, age, and consent fields increase privacy sensitivity.
6. **Audit logging is not consistently privileged.** Some audit insertion paths are broad.
7. **Realtime publication must follow the corrected participant policies.** Publishing a table is safe only if its RLS rules are also correct.

### Migration remediation plan

1. Export the current production schema, roles, policies, functions, triggers, indexes, buckets, and data into a secure backup.
2. Reconcile the actual production state into a new baseline migration.
3. Apply corrective RLS and constraints as separate reviewed migrations.
4. Test every migration from an empty staging database and from a production-like snapshot.
5. Add database integration tests for anonymous and each application role.
6. Remove ambiguous standalone schema files from the deployment path after the baseline is trusted; retain them only as historical reference if needed.

---

## 8. Frontend architecture and performance findings

## FE-01 — Homepage initial HTML is a loading shell

**Priority:** P2 / Medium
**Status:** Confirmed in source and retrieved production HTML

`src/app/page.tsx` is a client component. `useSearchParams()` requires a Suspense boundary, and the fallback is `Loading Vibe...`.

The public production response contained:

- Page title and structured metadata.
- Client chunk references.
- Inline theme/service-worker scripts.
- `Loading Vibe...`

It did not contain meaningful server-rendered event or navigation content in the retrieved HTML.

**Impact:** content depends on JavaScript execution and hydration, which can worsen perceived load, low-end mobile performance, and initial crawl/social rendering.

**Solution:**

- Make the route a Server Component.
- Read search parameters on the server where possible.
- Fetch the first page of public events on the server.
- Render meaningful HTML inside Suspense while smaller interactive islands hydrate.
- Keep only filters, menus, and client-specific state in client components.

---

## FE-02 — Full event collection is fetched and filtered in the browser

**Priority:** P2 / Medium
**Status:** Confirmed in source

`WhatsOnFeed` loads local events, triggers synchronization, then filters/search/sorts/maps results locally. `syncEventsWithSupabase()` requests `/api/events/list?t=${Date.now()}` with no-store/no-cache behavior.

There is no pagination or virtualization. Search examines title, tagline, description, category, location, organizer, tags, and price for each event.

**Impact:** network payload, parsing, React render count, and main-thread filtering grow with the entire event catalog. Cache-busting timestamps reduce reusable responses.

**Solution:**

- Add server-side search/filter/sort/pagination.
- Return only fields required by cards.
- Use a bounded initial page, such as 12–24 events, with explicit cursor pagination.
- Cache public discovery responses briefly with correct invalidation.
- Use URL-backed filter state and server loading/error boundaries.
- Consider virtualization only after server pagination; it is not a substitute for it.

---

## FE-03 — Global client tree performs work on every route

**Priority:** P2 / Medium
**Status:** Confirmed in source

`src/app/layout.tsx` globally mounts:

- `ThemeProvider`
- `ScrollResetManager`
- `SplashScreen`
- `AmbientBackground`
- `SmoothScroll`
- `PWARegister`
- `AutoLocationDetector`
- `PlatformTelemetry`
- `GlobalToast`

This makes animation, location, auth/telemetry, PWA, theme, and scrolling concerns part of the common startup path.

**Solution:** keep only genuinely global, lightweight providers in the root layout. Move feature-specific effects into route layouts or components. Lazy-load noncritical UI after first meaningful paint.

---

## FE-04 — First-session splash is heavy and delays interactivity

**Priority:** P2 / Medium
**Status:** Confirmed in source; exact runtime cost unmeasured

`src/components/vibe/splash.tsx` is 1,017 lines. It:

- Runs a 240 Hz physics simulation and animation-frame loop.
- Can run for roughly 5.5 seconds on desktop.
- Loads two eager logo images.
- Contains inline CSS and large base64 beam assets.
- Locks body scroll and installs global keyboard/resize listeners.
- Mounts after hydration even though it respects reduced motion.

**Solution:** remove it from the startup path, make it a one-time optional marketing overlay after content is interactive, shorten it, replace the physics loop with a short CSS animation, and move assets out of inline CSS. Measure first-input delay before and after.

---

## FE-05 — Poster components request duplicate artwork

**Priority:** P2 / Medium
**Status:** Confirmed in source; actual network duplication unmeasured

- `PosterImage` renders a blurred backdrop and foreground copy when ratios differ.
- `EventHero` renders an ambient blurred copy.
- `EventHeroSlide` renders another blurred copy plus the foreground.

Combined, the same hero image can be requested at multiple optimized sizes/layers.

**Solution:** generate tiny explicit placeholder/ambient assets during poster processing, reuse a stored dominant color or CSS gradient, render one foreground image, and ensure `sizes` matches the actual layout.

---

## FE-06 — Cards install per-item effects and use non-semantic navigation

**Priority:** P2 / Medium

`EventCard` is a clickable `div` using `router.push`. Each card parses `localStorage` and installs a window listener in its own effect. It also has unused `Link` and `Image` imports.

**Impact:** avoidable work scales with card count, and keyboard/screen-reader/crawlability behavior is weaker than a real link.

**Solution:** use a semantic link for primary navigation, isolate save/like state into a shared store or context, and avoid per-card global listeners.

---

## FE-07 — Large client pages mix unrelated concerns

**Priority:** P2 / Medium

Examples:

- `src/app/vibes/page.tsx` — 2,220 lines combining feed state, filters, RSVP, auth, modals, comments, likes, wheel/keyboard listeners, animation, and rendering.
- `src/app/organizer/check-in/page.tsx` — 1,492 lines.
- `src/app/profile/page.tsx` — 1,182 lines.
- `src/app/manage/[token]/page.tsx` — 1,169 lines.
- `src/components/events/SingleStepCreateForm.tsx` — 1,754 lines.

`/vibes` also loads broad RSVP data into browser state and filters by email locally.

**Solution:** split by feature/state/component, move authorization-sensitive data to server loaders, and dynamically import modals and secondary panels.

---

## FE-08 — Client/server imports are not consistently guarded

**Priority:** P2 / Medium

`DetailInspector.tsx` and `CreateVibeModal.tsx` import `getCategoryCover` from a server AI module that statically imports the Google SDK. Other client components import large shared modules.

**Solution:** use explicit client API functions, `server-only` boundaries, and dependency-injection or shared pure helpers instead of importing server integration modules into client components.

---

## FE-09 — PWA caching is too broad and registration is duplicated

**Priority:** P2 / Medium

`layout.tsx` registers `/sw.js`, and `PWARegister` registers it again. In development, `PWARegister` unregisters service workers and deletes all cache entries for the origin.

`public/sw.js` caches every successful same-origin GET response, not just static assets. Cache writes are not wrapped in `event.waitUntil`.

**Impact:** stale HTML, confusing development behavior, unnecessary cache writes, and possible caching of responses that should not be persistent.

**Solution:**

- Register the service worker once.
- Use a static-asset allowlist and network-first navigation strategy.
- Never cache authenticated/private API responses.
- Add cache versioning and cleanup.
- Use `event.waitUntil()` for cache work.
- Test upgrades with an already-installed PWA.

---

## FE-10 — Fonts, global CSS, and animation increase initial work

**Priority:** P2 / Medium

- Three font families are loaded: Inter, Bricolage Grotesque, and Outfit.
- Bricolage uses four weights and Outfit three.
- `src/app/globals.css` is approximately 3,173 lines.
- It contains many blur/backdrop-filter, `will-change`, animation, and transition combinations.
- Lenis and Framer Motion are used broadly.

**Solution:** reduce font families/weights, subset and preload only critical fonts, split CSS by route/feature, audit expensive filters on mobile, respect reduced motion, and lazy-load noncritical animation paths.

---

## FE-11 — Global location and telemetry effects run outside their feature context

**Priority:** P2 / Medium

`AutoLocationDetector` requests geolocation globally. Its copy says location is never shared or tracked, but `src/lib/location.ts` sends coordinates to Nominatim for reverse geocoding.

`PlatformTelemetry` sends an initial heartbeat and repeats it, including pathname and user email.

**Solution:**

- Trigger location only when the user requests distance-based discovery.
- Explain the third-party reverse-geocoding request accurately before consent.
- Minimize telemetry data and make it opt-in where required.
- Do not include email in routine analytics events unless there is a clear need and lawful basis.

---

## FE-12 — Performance has not been measured against a baseline

**Priority:** P2 / Medium

No reliable Lighthouse/Core Web Vitals baseline was obtained. Source review identifies likely costs but cannot rank their real-world contribution.

**Required measurement plan:**

1. Profile a production-like mobile device and throttled network.
2. Capture LCP, INP, CLS, TBT, total transfer size, initial/route JavaScript, long tasks, image bytes, and API payload sizes.
3. Compare cold first visit, returning visit with service worker, search/filter interactions, `/vibes`, and event detail.
4. Measure before and after each performance change independently.
5. Add real-user monitoring with privacy-conscious aggregation.

Suggested initial targets, not current measurements:

- Mobile p75 LCP below 2.5 seconds.
- Mobile p75 INP below 200 ms.
- CLS below 0.1.
- No multi-second mandatory splash.
- A bounded first discovery page rather than the full catalog.
- A documented reduction in homepage initial JavaScript and image bytes.

---

## 9. Dead code, duplication, and unwanted artifacts

Unreferenced source files do not necessarily ship to users, but they still increase repository size, search noise, maintenance cost, and accidental-import risk.

### Likely safe cleanup candidates after a final reference check

| Candidate | Evidence | Action |
|---|---|---|
| `src.zip` | Tracked 722 KB source archive duplicates the working tree. | Remove from version control after confirming no release process consumes it. |
| `src/components/wizard/EventWizard.tsx` | Exact-name search found only its definition/imports within the file. | Remove after checking dynamic string imports and external documentation. |
| `src/components/common/CustomCursor.tsx` | Returns `null`; exact-name search found no importer. | Remove file and verify whether `src/app/cursor/` is still linked. |
| Unused `Link`/`Image` imports in `EventCard.tsx` | Present but unused. | Remove in a normal lint cleanup. |
| `clsx` and `tailwind-merge` dependencies | Found in manifest/lockfile but not source imports. | Remove after checking scripts/config/plugins, then update lockfile. |
| `.DS_Store` | Present in the root and already ignored. | Delete from the working tree; no tracked change expected. |

### Verify before deletion

| Candidate | Why verification is required |
|---|---|
| `dist/whatsapp-bridge.js` | Deployment or operational scripts may execute it directly. |
| Unreferenced-looking `public/site-assets` files | Database event rows may store their URLs. |
| Byte-identical icons/logos | Persisted database URLs, manifests, emails, or social images may reference a specific path. |
| Sample event IDs and assets | Hardcoded production records may depend on them. |
| Existing Markdown documents | They may contain release history or operational decisions even if stale. |
| Old API routes | They may be called by deployed clients, webhooks, the bridge, or external integrations. |
| Supabase standalone schemas | They may reflect the only documentation of the deployed database state. |

### Generated directories

`.next`, `node_modules`, and `auth_info_baileys` are generated/session state and should remain ignored. Deleting `.next` can be useful for a clean diagnostic build, but it is not a performance fix for users.

---

## 10. Dependencies, build, testing, and CI

### Dependency findings

| Area | Finding | Recommendation |
|---|---|---|
| Next.js | Pinned to `14.2.15`. The December 2025 advisory fixed the 14.x line at `14.2.35`; current October 2026 guidance provides patched releases on 15.5/16.4. | Plan migration to a currently supported patched release. Do not assume `14.2.35` is the final security target. Test routing, middleware, caching, fonts, images, and APIs. |
| Image optimization | SVG is allowed and remote hosts include wildcards. October 2026 guidance includes a critical Image Optimization vulnerability and a `sharp >= 0.35.5` workaround for the relevant image issue. | Remove wildcard/SVG exposure and inspect the resolved transitive Sharp version. Upgrade the framework through a supported line. |
| Gemini SDK | Uses deprecated `@google/generative-ai` `^0.21.0`. Official support ended 30 November 2025. | Migrate to `@google/genai` and regression-test extraction/generation prompts and response parsing. |
| WhatsApp | Uses `@whiskeysockets/baileys` `7.0.0-rc14`, a release candidate, in web runtime dependencies. | Isolate and pin a stable tested bridge release. |
| Node | Engine declares Node `24.x` while the framework is Next 14. | Verify the exact deployment runtime and compatibility; align local, CI, bridge, and production versions. |
| Utility packages | `clsx` and `tailwind-merge` appear unused. | Remove after reference checks. |
| Email/QR/bridge packages | Mixed into the main web dependency graph. | Separate server-only and bridge dependencies in the target workspace. |

### Tooling gaps

- No `test` script.
- No dedicated `typecheck` script.
- No ESLint dependency/configuration was found, although `package.json` defines `next lint`.
- No CI workflow was found.
- The main `tsconfig.json` excludes `scripts`; bridge compilation uses separate command-line settings and `skipLibCheck`.
- No automated RLS, authorization, API contract, accessibility, visual regression, or performance budget tests were found.
- Earlier read-only validation reported a passing TypeScript check, but that does not validate runtime authorization, database policies, UI behavior, or production deployment.

### Required quality baseline

Add:

```text
pnpm typecheck
pnpm lint
pnpm test
pnpm test:integration
pnpm build
pnpm audit:dependencies
```

CI should run on every pull request and block merges on:

- TypeScript errors.
- Lint errors.
- Unit/integration failures.
- Missing environment schema validation.
- New high/critical dependency findings without documented acceptance.
- Unauthorized-access tests for every privileged endpoint.
- Migration/RLS tests.
- A production build.

---

## 11. Live-site observations and limitations

### Observed on 25 November 2026

A read-only fetch of `https://vibe.swaniki.com/` returned:

- Title: `Vibe by Swaniki — Whitelabel Event Network & Discovery in India`.
- Structured WebSite/Organization metadata.
- Theme, manifest, icon, Open Graph, and Twitter metadata.
- Inline theme and service-worker registration scripts.
- Multiple Next.js client chunks and three WOFF2 font references.
- A visible `Loading Vibe...` fallback rather than meaningful server-rendered event/navigation content.

This supports the source-level conclusion that the homepage relies on client hydration for its primary content.

### Not measured

- LCP, INP, CLS, TBT, or field Core Web Vitals.
- JavaScript execution time or long tasks.
- API response times and payload sizes.
- Image request duplication in the browser.
- Console errors or hydration warnings.
- Mobile layout and touch behavior.
- Authenticated, organizer, admin, RSVP, or management flows.
- Production vulnerability exploitability.

PageSpeed mobile and desktop requests returned HTTP 429, and browser interaction was denied. The report therefore does not invent scores or claim that a specific file caused a measured number of milliseconds.

---

## 12. Proposed frontend/backend structure

The safest approach is an incremental feature-oriented refactor inside Next.js, followed by extracting the WhatsApp bridge. Avoid a big-bang rewrite.

### Recommended workspace

```text
vibe-by-swaniki/
├── apps/
│   ├── web/                         # Next.js application
│   └── whatsapp-bridge/             # Baileys service, separate deployable
├── packages/
│   ├── contracts/                   # Shared DTOs, validation schemas, event names
│   └── config/                      # Shared TypeScript/lint/test configuration
├── supabase/
│   ├── migrations/                  # One canonical ordered migration history
│   ├── functions/                   # Optional transactional/security-definer functions
│   └── tests/                       # RLS and database integration tests
├── docs/
│   ├── architecture/
│   ├── operations/
│   ├── security/
│   └── decisions/
├── package.json                     # Workspace scripts only
├── pnpm-workspace.yaml
└── pnpm-lock.yaml
```

### Recommended web source layout

```text
apps/web/src/
├── app/                             # Route shells, layouts, metadata, loading/error states
│   ├── (public)/
│   ├── (auth)/
│   ├── (host)/
│   ├── (admin)/
│   └── api/                         # Thin HTTP adapters only
├── features/
│   ├── discovery/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── client-api.ts
│   │   └── schemas.ts
│   ├── events/
│   ├── auth/
│   ├── rsvps/
│   ├── passes/
│   ├── communication/
│   ├── vibes/
│   ├── organizer/
│   └── admin/
├── server/
│   ├── auth/                        # Session verification and authorization policies
│   ├── db/
│   │   ├── repositories/
│   │   └── transactions/
│   ├── services/                    # Domain operations
│   ├── integrations/                # Supabase, email, AI, Telegram, storage
│   ├── http/                        # Route wrappers, errors, rate limits
│   └── security/                    # URL validation, tokens, signing, audit helpers
├── components/ui/                   # Generic design-system primitives
├── lib/                             # Pure shared utilities only
├── styles/                          # Global tokens plus route/feature CSS
└── types/                           # Shared framework-agnostic types
```

### Boundary rules

1. `server/` and privileged Supabase clients must never be imported into client components.
2. Route handlers must not contain large domain workflows; they call services.
3. Every privileged service method performs its own authorization or receives a verified actor from a trusted caller.
4. Public list endpoints return explicit DTOs and bounded pages.
5. Browser storage is a cache, not the source of truth for events, roles, RSVPs, or permissions.
6. Shared packages contain schemas/types, not database clients or secrets.
7. Feature code owns its components, state, and client API calls.
8. Dynamic imports are used for modals, editors, admin tools, walkthroughs, and other noncritical UI.
9. Environment validation occurs at server startup; public variables contain no authority or secrets.
10. The bridge communicates through authenticated, versioned HTTP/queue contracts and has independent deployment credentials.

---

## 13. Prioritized remediation roadmap

## Phase 0 — Immediate containment

**Goal:** stop plausible unauthorized privileged access without destabilizing the database.

1. Compare the deployed commit/build with the audited checkout.
2. Preserve Supabase, hosting, email, AI, and webhook logs for review.
3. Restrict or temporarily disable the critical routes listed in SEC-01.
4. Protect event deletion, profile update/delete, role assignment, email dispatch, AI creation, and RSVP mutations with verified authentication and authorization.
5. Remove public management-by-ID/slug fallback.
6. Make Telegram/WhatsApp verification fail closed; rotate fallback/deployed webhook secrets.
7. Disable arbitrary image proxy/crawler fetching until URL controls exist.
8. Correct the `events` delete policy and public RSVP/message/profile read policies in staging, then production after review.
9. Add a framework security patch or supported upgrade plan, prioritizing the image-optimizer exposure.
10. Review historical logs for abnormal deletes, profile/role changes, RSVP changes, email volume, AI usage, and webhook traffic. Do not assume a breach occurred merely because a route is unsafe.

**Exit criteria:** anonymous callers cannot perform privileged mutations or read private PII; missing webhook secrets reject requests; critical RLS tests pass; backups exist.

---

## Phase 1 — Data integrity, identity, and privacy

**Goal:** make core user workflows correct under concurrency and misuse.

1. Replace custom/client-trusted identity with verified sessions.
2. Make OTP durable, cryptographically generated, rate-limited, single-use, and role-neutral.
3. Remove account-enumeration behavior where practical.
4. Implement transactional RSVP creation, capacity enforcement, deduplication, and server-generated pass serials.
5. Enforce organizer/guest ownership on RSVP, manage, check-in, and communication routes.
6. Consolidate messaging APIs and participant authorization.
7. Return minimal DTOs without email/phone/private responses in public payloads.
8. Fix email delivery result propagation and logging.
9. Correct geolocation consent and third-party disclosure.
10. Replace synthetic telemetry with real, privacy-conscious analytics.
11. Establish a canonical Supabase migration baseline.

**Exit criteria:** authorization matrix tests pass; concurrent RSVP tests do not oversell or duplicate; private data is absent from public responses; OTP and email failure states are honest and observable.

---

## Phase 2 — Performance and frontend architecture

**Goal:** reduce time to meaningful content and main-thread work.

1. Convert the homepage to Server Components with server-loaded initial events.
2. Add SQL filtering, sorting, and keyset pagination.
3. Remove full-catalog cache-busted synchronization from first render.
4. Split `store.ts`, `auth.ts`, and oversized pages.
5. Deduplicate poster image layers and use tiny generated placeholders.
6. Remove or defer the splash; simplify animation and reduced-motion behavior.
7. Narrow global providers and lazy-load noncritical features.
8. Fix PWA registration and caching rules.
9. Reduce fonts/CSS/blur workload.
10. Re-measure mobile cold load, returning load, search, event detail, and `/vibes`.

**Exit criteria:** measured budgets in Section 8 pass on a production-like mobile profile; initial discovery payload is bounded; no mandatory multi-second splash; poster requests do not multiply unnecessarily.

---

## Phase 3 — Workspace, tooling, and cleanup

**Goal:** make the improved architecture maintainable.

1. Extract the WhatsApp bridge.
2. Add typecheck, lint, unit, integration, RLS, accessibility, visual, and performance checks.
3. Add CI and dependency-update review.
4. Migrate from the deprecated Gemini SDK.
5. Consolidate architecture/operations/security documentation.
6. Remove verified dead files, unused dependencies, tracked archives, and duplicate assets.
7. Add structured logs, traces, alerts, and an authorization audit trail.
8. Document incident response, secret rotation, database rollback, and PWA upgrade procedures.

**Exit criteria:** a fresh checkout can install, validate, test, and build from canonical migrations; the bridge deploys independently; cleanup candidates have owners and evidence.

---

## 14. Verification plan and acceptance tests

### Security tests

For every mutating API, test:

- No credentials.
- Expired/invalid credentials.
- Authenticated guest.
- Organizer who owns the resource.
- Organizer who does not own the resource.
- Curator.
- Admin.
- Superadmin where applicable.
- Missing environment configuration.
- Malformed, oversized, and unexpected input.

Assert both HTTP status and response body. A `200` with an error flag is not acceptable for authorization failure.

### RLS tests

Use separate anon/authenticated JWTs to verify:

- Public users see only public event fields.
- Guests cannot list other guests' RSVP PII.
- Organizers see RSVPs only for their events.
- Users cannot change roles or ownership fields.
- Message participants can read only their conversations.
- Service-role-only tables reject anon/authenticated writes.
- Storage bucket policies match the intended upload flow.

### Data-integrity tests

- Invalid event reference never falls back to another event.
- Simultaneous RSVP requests at capacity do not oversell.
- Duplicate submissions are idempotent or rejected by a unique constraint.
- Pass serials are unique and server-generated.
- Failed storage/email operations do not report complete success.
- Management tokens expire and can be revoked.

### Performance tests

- Cold mobile first visit.
- Returning visit with a service worker.
- Search and category/date filters.
- Long event lists with pagination.
- Event detail and poster-heavy feeds.
- `/vibes` scroll and modal interactions.
- Reduced-motion and low-power device behavior.

Record JavaScript bytes, image bytes, API payloads, long tasks, LCP, INP, CLS, and TBT. Keep a before/after table in the project documentation.

### Release gates

Do not release the refactor until:

- All P0 findings are closed or explicitly contained.
- RLS and authorization tests pass.
- Canonical migrations apply cleanly.
- Core create/RSVP/manage/check-in/auth flows pass regression tests.
- Production build succeeds on the declared runtime.
- Performance budgets are measured, not assumed.
- Rollback and secret-rotation procedures are documented.

---

## 15. Final assessment

The project needs two parallel tracks:

- **Security stabilization first**, because public service-role mutations and permissive RLS create immediate data-integrity and privacy risk.
- **Incremental architecture and performance work second**, because server-side discovery, smaller client boundaries, bounded data loading, and lighter startup effects address the reported slowness.

The existing feature set does not require a complete rewrite. A safer path is to introduce trusted server services and authorization wrappers, migrate one feature at a time, measure each change, and delete code only after its runtime and database references are understood.

---

## 16. External sources

- [Next.js security update — 11 December 2025](https://nextjs.org/blog/security-update-2025-12-11)
- [Next.js security update — 14 October 2026](https://nextjs.org/blog/nextjs-security-update-october-14-2026)
- [Next.js v14.2.35 release](https://github.com/vercel/next.js/releases/tag/v14.2.35)
- [Archived Google Gemini JavaScript SDK](https://github.com/google-gemini/deprecated-generative-ai-js)
- [Google Gen AI JavaScript SDK](https://github.com/googleapis/js-genai)
- [Production site reviewed](https://vibe.swaniki.com/)
