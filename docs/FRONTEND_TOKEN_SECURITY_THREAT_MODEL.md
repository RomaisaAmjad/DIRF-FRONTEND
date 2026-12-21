# Aegis Frontend Token Security Threat Model

**Repository:** `DIRF-FRONTEND`  
**Prepared by:** Lubaba (Aegis Phase 3 Remediation & Hardening)  
**Scope:** Frontend token storage, session lifecycle, Next.js API proxy authorization, and client-side `401`/`403` handling  

---

## 1. Purpose and Scope

This document defines the token security threat model for the **Aegis: Multi-Modal Identity & Consent Gateway** Next.js frontend (`DIRF-FRONTEND/dirf-frontend`). It records the verified authentication architecture, exact browser token storage locations, backend JWT contract, threats and residual risks, mitigations implemented during Phase 3 remediation, and recommended next steps (including Next.js BFF `HttpOnly` cookie migration).

**Out of scope:**
- Biometric matching accuracy or clone detection accuracy claims (voice similarity alone does not establish clone detection accuracy without genuine, impostor, replay, and synthetic-clone evaluation).
- Direct backend (`DIRF-BACKEND`) database schema or migration changes.

---

## 2. Current Authentication Architecture

1. **Login & Signup (`app/(auth)/login/page.tsx`, `app/(auth)/signup/page.tsx`):**
   - `login/page.tsx` (`rememberMe` defaults to `false`) posts credentials to `POST /api/v1/auth/login` via `handleAuthRequest()` in `app/api/_lib/auth.ts`.
   - `signup/page.tsx` posts registration data to `POST /api/v1/auth/signup` via `handleAuthRequest()` and calls `useAppStore.login(..., true, role)` (`rememberMe=true`).
   - `app/lib/authResponse.ts` (`getAuthCredentials()`, `isDemoAuthResponse()`) extracts `{ token, subjectId, role }` from the JSON response.
   - `app/api/_lib/auth.ts` returns the backend JSON payload `{ user, token }` directly to browser JavaScript without setting any `Set-Cookie` header. (Demo auth fallback is disabled by default and rejected in production via `app/lib/fallbacks.ts`.)
2. **Client State & Persistence (`app/store/useAppStore.ts`):**
   - `useAppStore.login()` stores `token` in Zustand in-memory state and writes `accessToken`, `subjectId`, `userRole`, `userName`, `userEmail`, and `authMode` to either `localStorage` (`rememberMe=true`) or `sessionStorage` (`rememberMe=false`).
   - `useAppStore.logout()` removes all six keys from both `localStorage` and `sessionStorage` and resets Zustand state.
3. **App Shell Session Guard (`app/components/AppShellLayout.tsx`):**
   - On mount, `AppShellLayout` reads `localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken")` (`L77`).
   - If no token is found, it redirects to `/login` (`L78-L80`).
   - If a token is found, it decodes the middle JWT segment using `atob()` (`L88-L103`) to display user metadata, **without** verifying the JWT signature or checking the `exp` claim, and **without** rehydrating `token` into `useAppStore`.
4. **Next.js API Proxy Layer (`app/api/**`):**
   - Browser pages call same-origin Next.js Route Handlers under `app/api/**`, which forward requests to the Express backend (`getBackendUrl()` in `app/api/_lib/backend.ts`).

---

## 3. Token Storage Locations and Exact Code References

**JWTs are NOT stored in `HttpOnly` cookies.** Access tokens (`accessToken`) are stored in JavaScript-accessible Web Storage (`localStorage` or `sessionStorage`) and Zustand memory:

| Operation | File & Line(s) | Function / Location | Storage Key(s) & Behavior |
|---|---|---|---|
| Write & clear on login/logout | `app/store/useAppStore.ts` (`L85-L120`) | `login()`, `logout()` | Clears both storages, then writes `accessToken`, `subjectId`, `userRole`, `userName`, `userEmail`, `authMode` to `localStorage` or `sessionStorage`. |
| Update `subjectId` / role | `app/store/useAppStore.ts` (`L137`, `L153`) | `setSubjectId()`, `setUserRole()` | Checks `sessionStorage.getItem("accessToken") ? sessionStorage : localStorage` to update metadata. |
| Shell guard & JWT decode | `app/components/AppShellLayout.tsx` (`L75-L84`) | `useEffect` auth check | Reads `localStorage` first for `accessToken`, `sessionStorage` first for `authMode`, `userName`, `userEmail`. |
| Alerts page | `app/alerts/page.tsx` (`L108`, `L120`, `L152`, `L201`, `L244`, `L277`, `L322`) | `useEffect`, `fetchAlerts`, `fetchThreats`, `handleSimulateAttack`, `handleReactivateClient`, `markAsRead` | Reads `token \|\| localStorage \|\| sessionStorage` (`accessToken`). |
| Asset Rights page | `app/asset-rights/page.tsx` (`L119-L124`) | `getStoredAuth()` | Reads `sessionStorage` before `localStorage` for `accessToken` and `subjectId`. |
| Behavioral Memory page | `app/behavioral-memory/page.tsx` (`L99`, `L155`) | `getActiveToken()`, `loadOwnSubject` | Reads `token`, then `localStorage` before `sessionStorage` for `accessToken` and `subjectId`. |
| Consent page | `app/consent/page.tsx` (`L97`, `L144-L145`) | `useEffect`, `handleSubmit` | Reads `token \|\| localStorage \|\| sessionStorage` (`accessToken`). |
| Dashboard page | `app/dashboard/page.tsx` (`L183-L184`, `L294-L295`, `L336-L337`, `L415-L416`) | `loadConsent`, `loadMutations`, `loadOverview`, `verifyChain` | Reads `token \|\| localStorage \|\| sessionStorage` (`accessToken`). |
| Ownership Tag page | `app/ownership-tag/page.tsx` (`L59-L73`) | `getStoredAuth()` | Reads `sessionStorage` before `localStorage` for `accessToken` and `subjectId`. |
| Royalties page | `app/royalties/page.tsx` (`L153`, `L164`) | `authenticatedRequest()` | Reads `sessionStorage` before `localStorage` for `accessToken` and `userRole`. |
| User Memory page | `app/user-memory/page.tsx` (`L227`) | `getActiveToken()` | Reads `token \|\| localStorage \|\| sessionStorage` (`accessToken`). |
| Permission Drawer | `app/components/PermissionDrawer.tsx` (`L73-L78`) | `getStoredAuth()` | Reads `sessionStorage` before `localStorage` for `accessToken` and `subjectId`. |
| Royalty Ledger Card | `app/components/RoyaltyLedgerCard.tsx` (`L82-L83`) | `useEffect` fetch | Reads `token \|\| sessionStorage \|\| localStorage` (`accessToken`). |

---

## 4. Token Lifetime and Backend Authentication Behavior

Verified in `DIRF-BACKEND`:
- **JWT Issuance (`utils/auth-jwt.util.js`, `services/auth.service.js`):**
  - `DEFAULT_LOGIN_TOKEN_TTL = '8h'` (configured via `signLoginToken()` / `verifyLoginToken()`).
  - `signupUser()` and `loginUser()` return `{ user, token }` in JSON.
- **No Refresh Token or Server-Side Revocation:**
  - The backend issues a single `8h` stateless JWT on login/signup. **No refresh-token rotation** and **no server-side JWT blocklist/revocation store** exist in the current implementation.
- **Bearer-Only User Middleware (`middlewares/authenticate-user.middleware.js`):**
  - `authenticateUser` reads `Authorization: Bearer <token>` from `req.headers.authorization`, verifies it with `verifyLoginToken()`, checks `User.findByPk(...)` and `user.isActive`, and sets `req.actor = { type: user.role === 'staff' || user.role === 'admin' ? 'staff' : 'identity_subject', id: user.id }`.
  - Direct backend CORS (`app.js`: `app.use(cors());`) does not configure `credentials: true` or `cookie-parser`.

---

## 5. Threat Model

### 5.1 Cross-Site Scripting (XSS) Token Exposure
- **Vector:** Any XSS vulnerability (e.g., compromised dependency or unsafe rendering) executes JavaScript in the frontend origin and reads `localStorage.getItem("accessToken")` / `sessionStorage.getItem("accessToken")`.
- **Impact:** **High (P1).** An attacker could perform actions permitted by the stolen token on endpoints that accept it, until the token expires or is otherwise invalidated.
- **Status:** **XSS risk is NOT eliminated** because `accessToken` remains in Web Storage.

### 5.2 Token Theft and Replay
- **Vector:** Exfiltrated `accessToken` values are replayed from an attacker's client directly against `app/api/**` or `DIRF-BACKEND` with `Authorization: Bearer <stolen_jwt>`.
- **Impact:** **High (P1).** Because there is no server-side JWT revocation list or token binding, logout in the browser does not invalidate a stolen token until its `8h` `exp` expires (unless the user's `User.isActive` flag is disabled in the database).

### 5.3 Stale or Expired Sessions
- **Vector:** `AppShellLayout.tsx` (`L88-L103`) decodes the JWT payload with `atob()` without checking `exp`, and does not rehydrate `useAppStore.token`.
- **Impact:** **Medium (P2).** Users returning after `8h` remain inside protected dashboard routes until an API request returns `401`. Additionally, different pages check `localStorage` vs. `sessionStorage` in opposite orders (`AppShellLayout`/`dashboard`/`behavioral-memory` check `localStorage` first; `asset-rights`/`ownership-tag`/`royalties`/`PermissionDrawer` check `sessionStorage` first).

### 5.4 Inconsistent Logout and `401`/`403` Handling
- **Current behavior:**
  - `app/dashboard/page.tsx` (`L196-L200`), `app/alerts/page.tsx` (`L126-L129`, `L162-L165`, `L210-L213`, `L330-L333`), and `app/behavioral-memory/page.tsx` (`L127-L130`, `L172-L175`) call `logout()` and `router.replace("/login")` on `401`.
  - `app/consent/page.tsx` (`useEffect` at `L110` ignores `!response.ok`), `app/ownership-tag/page.tsx`, `app/royalties/page.tsx`, and `app/user-memory/page.tsx` do not clear Web Storage via `logout()` on `401`.
  - `403` responses (e.g., cross-subject access denials from secured backend ownership checks) are surfaced as inline error alerts without wrongly logging the user out.
- **Impact:** **Medium (P2).** Stale tokens can linger in Web Storage after expiration on pages that omit `401` cleanup.

### 5.5 Unauthorized Access Through Insecure Frontend Proxies
- **Vector:** Next.js Route Handlers previously fell back to server-side service credentials (`getBackendHeaders()` -> `x-api-key` / `x-api-secret`) or hardcoded fallback literals when `Authorization: Bearer` was missing, bypassing user identity and ownership enforcement.
- **Status:** Core user-facing proxies (`consent`, `audit-log`, `alerts`, `behavioral-memory`, `asset-rights`, `royalties`, `source-tags`, `user-memory`, `exfiltration`) now enforce `Bearer` auth and return `401` when missing. However, **frontend proxy protection is distinct from direct backend route protection**: anyone reaching `DIRF-BACKEND` directly is governed by Express middleware, not Next.js proxies.

---

## 6. Existing Security Controls

1. **Strict `Bearer` Enforcement on User-Facing Proxies:**
   - `app/api/consent/route.ts` (`GET`, `POST`, `PATCH`), `app/api/consent/enroll/route.ts`, `app/api/consent/voice/route.ts`
   - `app/api/_lib/auditProxy.ts` (`/api/audit-log`, `/api/audit-log/data-access`) & `app/api/audit-log/verify/route.ts`
   - `app/api/alerts/route.ts` (`GET`), `app/api/alerts/stats/route.ts`, `app/api/alerts/[alertId]/read/route.ts` (`PATCH`, `PUT`)
   - `app/api/_lib/behavioralMemory.ts` (`/api/behavioral-memory`, `/api/behavioral-memory/[subjectId]`)
   - `app/api/_lib/assetRights.ts`, `app/api/_lib/royalties.ts`, `app/api/_lib/sourceTags.ts`, `app/api/exfiltration/**`, `app/api/user-memory/me/**`
2. **Fail-Closed Service-to-Service Training Gate (`app/api/training-authorization/route.ts`):**
   - Hardcoded fallback URL (`http://127.0.0.1:5000`), fallback API key, and fallback API secret were removed; missing `DIRF_API_KEY` or `DIRF_API_SECRET` now fails closed with `503`.
3. **Fallback Safeguards (`app/lib/fallbacks.ts`):**
   - Demo auth, local consent fallback, and local audit fallback are off by default and blocked in `NODE_ENV=production`.
4. **Backend Ownership Enforcement (`DIRF-BACKEND`):**
   - Consent, Asset Rights, Source Ownership, Royalties, User Memory, Alerts (`GET /`, `/unread`, `/stats`, `PATCH`/`PUT /:alertId/read`), and Behavioral Memory (`GET /:subjectId/drift-history`) enforce `req.actor.id` / `IdentitySubject.userId` ownership checks on the backend.

---

## 7. Remaining Risks and Limitations

1. **Web Storage JWT Exposure Remains (`P1`):** `accessToken` is still stored in `localStorage` / `sessionStorage` and readable by JavaScript.
2. **No `exp` Check in `AppShellLayout.tsx` & Duplicated Storage Readers (`P2`):** `AppShellLayout` does not reject expired JWTs client-side, and storage precedence (`localStorage` vs. `sessionStorage`) differs across pages.
3. **Inconsistent `401` Logout Handling (`P2`):** `consent`, `ownership-tag`, `royalties`, and `user-memory` pages do not uniformly call `logout()` on `401`.
4. **Direct Backend Endpoints Without Strict User Auth (`DIRF-BACKEND`):**
   - `routes/audit-log.route.js` still uses `optionalAuthenticateUser` (`GET /`) and `optionalAuthInDev` (`GET /data-access`) for direct backend callers, even though the Next.js proxies require `Bearer`.
   - `app/api/clone-detection/route.ts` (`POST /api/clone-detection`) and `app/api/training-authorization/route.ts` (`POST /api/training-authorization`) are service-credential proxies (`getBackendHeaders()`) without user session checks; `app/api/alerts/trigger/route.ts` (`POST /api/alerts`) also uses `getBackendHeaders(true)` to match backend `authenticateClientApp`.
5. **No Refresh Tokens or Server-Side Revocation:** An `8h` JWT remains valid until expiration unless the user is deactivated.

---

## 8. Concrete Mitigation Plan

### Implemented Mitigations (Phase 3 Completed)
- Removed hardcoded fallback URL and credentials from `app/api/training-authorization/route.ts` (fails closed with `503`).
- Removed service-credential fallbacks from `app/api/consent/route.ts` (`POST`, `PATCH`), `app/api/_lib/auditProxy.ts`, `app/api/audit-log/verify/route.ts`, `app/api/alerts/route.ts` (`GET`), `app/api/alerts/stats/route.ts`, `app/api/alerts/[alertId]/read/route.ts` (`PATCH`, `PUT`), and `app/api/_lib/behavioralMemory.ts`; all now require `Authorization: Bearer <token>` (`401` when missing).
- Updated `app/asset-rights/page.tsx` (`loadPolicyAudit`), `app/alerts/page.tsx` (`fetchAlerts`, `markAsRead`), and `app/behavioral-memory/page.tsx` (`fetchHistory`, `loadOwnSubject`) to send `Authorization: Bearer` and restrict queries to the authenticated user's own data.

### Recommended Future Work
1. **Centralize Client Auth & Expiry Guard (`P2`):**
   - Replace per-page `getStoredAuth()` / `getActiveToken()` helpers with a single auth client utility that checks JWT `exp` in `AppShellLayout.tsx` and consistently invokes `logout()` + `/login` redirect on `401`.
2. **Next.js BFF `HttpOnly` Cookie Migration (`P1`):**
   - Update `app/api/_lib/auth.ts` (`login`/`signup`) to set an `HttpOnly`, `SameSite=Lax`, `Path=/` (`Secure` in production) cookie containing the backend JWT and omit `token` from the JSON response to browser JS.
   - Add `GET /api/auth/session` (returning non-sensitive user metadata and validating `exp`) and `POST /api/auth/logout` (clearing the cookie).
   - Read the cookie server-side in `app/api/_lib/backend.ts` (or a dedicated session helper) to attach `Authorization: Bearer <token>` when proxying to `DIRF-BACKEND`.
   - Enforce `Origin` / `Referer` CSRF validation on all state-changing `app/api/**` routes.
   - Remove `accessToken` from `useAppStore.ts`, `localStorage`, and `sessionStorage`.

---

## 9. Verification Evidence and Test Limitations

- **ESLint:** Passed (`exit 0`) on all modified/added Phase 3 frontend files (`app/api/training-authorization/route.ts`, `app/api/consent/route.ts`, `app/api/_lib/auditProxy.ts`, `app/api/audit-log/verify/route.ts`, `app/api/alerts/route.ts`, `app/api/alerts/stats/route.ts`, `app/api/alerts/[alertId]/read/route.ts`, `app/api/_lib/behavioralMemory.ts`, `app/asset-rights/page.tsx`, `app/alerts/page.tsx`, `app/behavioral-memory/page.tsx`, `__tests__/fallback-safeguards.test.tsx`, `__tests__/alerts-auth.test.ts`, `__tests__/behavioral-memory-auth.test.ts`).
- **Route Runtime Verification via `jiti` (mocked `fetch`):** Passed for `training-authorization`, `consent` (`POST`/`PATCH`), `auditProxy`, `audit-log/verify`, `alerts` (`GET`, `stats`, `[alertId]/read`, `trigger`), and `behavioral-memory` (`GET`, `[subjectId]`), confirming `401` on missing tokens, `Bearer` forwarding without `x-api-key`/`x-api-secret` on user routes, and `503` on missing training-authorization credentials.
- **Test Limitations (Unrun Suites):**
  - `vitest` (`npx vitest run`) **could not run** because `vitest`, `@testing-library/react`, `@vitejs/plugin-react`, and `react-icons` are listed in `package.json` but not installed in `node_modules`.
  - Full-project `tsc --noEmit` exited `2` due to those missing `node_modules` declarations.
  - Because no new dependencies were installed, `__tests__/fallback-safeguards.test.tsx`, `__tests__/alerts-auth.test.ts`, and `__tests__/behavioral-memory-auth.test.ts` require `npm ci` / `npm install` in a network-enabled environment to execute under Vitest.

---

## 10. Final Security Assessment

The Phase 3 proxy and backend authorization remediations addressed the identified unauthenticated proxy fallback vulnerabilities across user-facing Consent, Audit Log, Alerts, and Behavioral Memory proxies and removed hardcoded credentials from Training Authorization. However, because `accessToken` is still stored in browser Web Storage (`localStorage`/`sessionStorage`) and `AppShellLayout` does not enforce JWT `exp` or uniform `401` cleanup across every page, the frontend remains exposed to **P1 XSS token theft** and **P2 stale-session** risks until the recommended centralized `401`/expiry handler and Next.js BFF `HttpOnly` cookie migration are implemented.
