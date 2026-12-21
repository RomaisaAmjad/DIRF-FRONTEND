# Aegis — Multi-Modal Identity & Consent Gateway (Frontend)

**Aegis** (Digital Identity Rights Framework Gateway) is a consent-first web application for managing digital identity rights, voiceprint enrollment, scoped authorization, provenance tracking, royalty ledgers, exfiltration defense, and user data rights.

This repository contains the **Next.js App Router frontend** and server-side API proxy layer (`dirf-frontend/`) that connects to the Aegis Node.js/Express backend (`DIRF-BACKEND`) and its Python FastAPI voice embedding service.

---

## 1. Project Overview

### Purpose
Aegis enables identity subjects and administrators to enforce explicit, auditable permissions over how voice and identity assets are verified, trained on, and commercialized.

### Main Capabilities
- **Identity & Voice Enrollment:** Multi-step onboarding that captures user consent, processes uploaded audio transiently to compute a 192-dimensional speaker embedding, and persists only the embedding rather than the raw audio recording.
- **Scoped Consent Management:** Granular switches for Voice Verification, AI Training, and Commercial Use, backed by signed consent JWT receipts and expiry dates.
- **Voice Clone Verification & Source Ownership:** Audio upload verification returning `ALLOW`, `BORDERLINE`, or `DENY` decisions, paired with a custom provenance / source ownership schema inspired by C2PA concepts (SHA-256 `contentHash`, `parentTagId` lineage links, history, and field-level redaction; actual C2PA JUMBF manifests and cryptographic assertion signing are not implemented).
- **Asset Rights & Commercial Policy (Module 10):** Subject-scoped policy rules controlling commercial resale, transfer, and royalty requirements.
- **AI Training Gate (Module 7):** Fail-closed authorization check validating consent status, AI training permission, expiry, reaffirmation age, and data freshness.
- **Behavioral Drift & Security Alerts (Modules 4, 5, 13):** Tracks voice similarity drift snapshots, clone-detection alerts, and sliding-window API exfiltration incidents with client reactivation controls.
- **Royalty Ledger & User Data Rights (Modules 6, 8):** Displays owner/admin royalty summaries and supports GDPR-style data overview, JSON export, and deletion requests.

---

## 2. System Architecture

The system follows a **Next.js Backend-for-Frontend (BFF) proxy** pattern:

1. **Frontend (`DIRF-FRONTEND/dirf-frontend`):** A Next.js 16 (App Router) + React 19 + Mantine v9 client application backed by Next.js Route Handlers under `app/api/**`. Browser pages call `/api/*` on the Next.js server rather than calling the Express backend directly.
2. **Backend (`DIRF-BACKEND`):** A Node.js / Express 5 REST API (default local port `5001`) mounted at both `/api` and `/api/v1`, handling authentication, consent lifecycle, RBAC/ownership enforcement, audit hash chains, exfiltration monitoring, and royalties.
3. **Database (PostgreSQL + `pgvector`):** Accessed through Sequelize ORM (`pg`). Voiceprint embeddings are stored in `"IdentitySubjects"."voiceEmbedding"` as `vector(192)` with an HNSW cosine-similarity index (`vector_cosine_ops`).
4. **Python Voice Embedding Service (`DIRF-BACKEND/python-script`):** A FastAPI HTTP service (`voice_embedding_service.py`, default `http://127.0.0.1:8001`) using `speechbrain/spkrec-ecapa-voxceleb` to validate audio and compute normalized 192-dimensional speaker embeddings.

```mermaid
flowchart LR
  Browser["Browser UI (Next.js / Mantine / Zustand)"] -->|"HTTP JSON / FormData (/api/*)"| Proxy["Next.js Route Handlers (app/api/**)"]
  Proxy -->|"Bearer JWT or x-api-key / x-api-secret"| Backend["Express API Gateway (DIRF-BACKEND :5001)"]
  Backend -->|"Sequelize ORM"| DB[("PostgreSQL + pgvector")]
  Backend -->|"POST /embed (audio)"| Embed["Python FastAPI Voice Embedding Service (:8001)"]
```

---

## 3. Technology Stack

Verified against [dirf-frontend/package.json](./dirf-frontend/package.json), [dirf-frontend/vitest.config.ts](./dirf-frontend/vitest.config.ts), and `DIRF-BACKEND`:

| Layer | Technology | Version / Notes |
|---|---|---|
| Framework | Next.js (App Router, webpack build) | `16.3.1` |
| UI Library | React / React DOM | `19.2.8` |
| Component System | `@mantine/core`, `@mantine/hooks` | `^9.8.2` |
| Icons | `@tabler/icons-react` | `^3.53.0` |
| State Management | `zustand` | `^5.0.15` |
| Language & Linting | TypeScript (`^5`), ESLint (`^9`, `eslint-config-next` `16.3.1`) | Strict mode enabled (`tsconfig.json`) |
| Backend Runtime (external repo) | Node.js, Express (`^5.2.1`), Sequelize (`^6.37.8`) | PostgreSQL (`pg ^8.23.0`) + `pgvector` |
| Voice Service (external repo) | Python FastAPI, Uvicorn, SpeechBrain (`>=1.0,<2`), PyTorch (`>=2.2,<3`) | ECAPA-TDNN (`192`-dim embeddings) |

> **Verified discrepancy:** Although Tailwind CSS is sometimes mentioned in general project notes, `tailwindcss` is **not** installed or configured in `dirf-frontend/package.json`. All current UI styling uses Mantine Core v9 (`app/theme.ts`).

---

## 4. Repository Structure

```text
DIRF-FRONTEND/
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions CI (lint, typecheck, test, build)
├── README.md                       # Root project documentation (this file)
└── dirf-frontend/                  # Next.js application root
    ├── .env.example                # Environment variable template (copy to .env.local)
    ├── eslint.config.mjs           # ESLint 9 flat config (next/core-web-vitals + typescript)
    ├── next.config.ts              # Next.js configuration
    ├── package.json                # Application dependencies and scripts
    ├── package-lock.json           # npm lockfile
    ├── tsconfig.json               # TypeScript compiler configuration
    ├── vitest.config.ts            # Vitest + jsdom configuration (see Testing section)
    ├── vitest.setup.ts             # Testing Library / DOM polyfill setup
    ├── __tests__/                  # Component & workflow test files
    │   ├── auth-session.test.tsx
    │   ├── consent-workflow.test.tsx
    │   └── ui-states.test.tsx
    └── app/
        ├── (auth)/                 # Public authentication routes (/login, /signup, /forgot-password)
        ├── api/                    # Server-side Next.js API Route Handlers (proxies)
        │   ├── _lib/               # Shared backend URL, auth headers, and module proxy helpers
        │   ├── alerts/             # Alerts, stats, read, trigger proxies
        │   ├── asset-rights/       # Policy CRUD, check, revoke, resale, transfer proxies
        │   ├── audit-log/          # Audit log, data-access mutations, chain verification proxies
        │   ├── behavioral-memory/  # Drift history proxies
        │   ├── client-applications/# Commercial access admin proxy
        │   ├── clone-detection/    # Voice clone verification proxy
        │   ├── consent/            # Consent GET/POST/PATCH, enroll, voice update proxies
        │   ├── exfiltration/       # Threats, simulation, client reactivation proxies
        │   ├── royalties/          # Royalty list, stats, detail, settle proxies
        │   ├── source-tags/        # Provenance registration, chain lookup, redaction proxies
        │   ├── training-authorization/ # AI training gate proxy
        │   ├── user-memory/        # Profile overview, data export, deletion request proxies
        │   └── v1/auth/            # Login and signup proxies
        ├── alerts/                 # Security Alerts & Module 13 Exfiltration console
        ├── asset-rights/           # Module 10 Asset Rights & Resale Policy page
        ├── behavioral-memory/      # Module 5 Behavioral Memory page
        ├── components/             # AppShellLayout, PermissionDrawer, RoyaltyLedgerCard, etc.
        ├── consent/                # Voice enrollment & consent wizard
        ├── dashboard/              # Overview & forensic audit ledger
        ├── lib/                    # Response parsers and pagination helpers
        ├── ownership-tag/          # Source ownership registration, history, redaction & verification
        ├── royalties/              # Module 8 Royalty Ledger & admin controls
        ├── store/useAppStore.ts    # Zustand client auth, consent, and permission state
        ├── training-authorization/ # Module 7 AI Training Gate check page
        └── user-memory/            # Module 6 User Memory, Export, and Deletion page
```

---

## 5. Prerequisites

- **Node.js:** `20.x` (pinned in `.github/workflows/ci.yml`; `@types/node` is `^20`).
- **npm:** Included with Node.js 20 (`package-lock.json` is the repository lockfile).
- **Backend (`DIRF-BACKEND`):** Running Express API server (defaults to `http://localhost:5001`) connected to PostgreSQL with the `pgvector` extension enabled for voice embeddings.
- **Python Voice Embedding Service (`DIRF-BACKEND/python-script`):** Python 3 environment (exact Python minor version is not pinned in `requirements.txt`; Python 3.12 was observed in local bytecode cache) with packages from `requirements.txt` (`fastapi`, `uvicorn[standard]`, `speechbrain`, `torch`, `torchaudio`, `soundfile`, `numpy`, `scipy`, `huggingface_hub`) running at `VOICE_EMBEDDING_SERVICE_URL` (default `http://127.0.0.1:8001`).

---

## 6. Environment Configuration

All frontend environment variables are read **server-side** inside Next.js Route Handlers (`app/api/**`). No `NEXT_PUBLIC_*` environment variables are used.

Copy the template file inside `dirf-frontend/`:

```powershell
Set-Location dirf-frontend
Copy-Item .env.example .env.local
```

Verified environment variables used across `dirf-frontend/app/**` and `.env.example`:

| Variable | Scope | Purpose |
|---|---|---|
| `DIRF_BACKEND_URL` | Server-only | Base URL of the Express backend (e.g., local port `5001`). |
| `BACKEND_URL` | Server-only | Alternative backend base URL checked by `app/api/training-authorization/route.ts` before `DIRF_BACKEND_URL`. |
| `DIRF_API_KEY` | Server-only | Client application API key sent as `x-api-key` for service-authenticated endpoints. |
| `DIRF_API_SECRET` | Server-only | Client application secret sent as `x-api-secret` for service-authenticated endpoints. |
| `DEFAULT_USER_ID` | Server-only | Present in `.env.example` for optional local default configuration. |
| `AEGIS_DEMO_AUTH_ENABLED` | Server-only | Set to `false` by default; enables offline demo JWT fallback only in non-production when backend auth is unreachable. |
| `AEGIS_DEMO_AUTH_SECRET` | Server-only | Signing secret required if `AEGIS_DEMO_AUTH_ENABLED=true`. |
| `AEGIS_LOCAL_CONSENT_FALLBACK` | Server-only | Set to `false` by default; enables non-durable local consent fallback only in non-production. |
| `AEGIS_CONSENT_SIGNING_SECRET` | Server-only | Signing secret required when `AEGIS_LOCAL_CONSENT_FALLBACK=true`. |
| `NODE_ENV` | Runtime | Standard Node environment (`development`, `test`, `production`). |

> Never commit `.env*` files or place real API keys, secrets, JWTs, or database URLs in source control or documentation.

---

## 7. Installation

This repository standardizes on **npm** and `dirf-frontend/package-lock.json`.

For a clean dependency install:

```bash
cd dirf-frontend
npm ci
```

For standard local installation:

```bash
cd dirf-frontend
npm install
```

---

## 8. Running the Application

Run all commands from `dirf-frontend/`:

```bash
# Development server (Next.js default local URL: http://localhost:3000)
npm run dev

# Production build (uses webpack as configured in package.json)
npm run build

# Start production server after building
npm run start
```

Make sure the `DIRF-BACKEND` Express server (default port `5001`) and the Python voice embedding service (default port `8001`) are running when testing end-to-end flows.

---

## 9. Backend Integration

Browser components call same-origin Next.js API routes (`/api/...`), which forward requests to the Express backend via [app/api/_lib/backend.ts](./dirf-frontend/app/api/_lib/backend.ts):

- `getBackendUrl(path)` resolves `process.env.DIRF_BACKEND_URL` (defaulting to `http://localhost:5001`).
- **Routes strictly requiring user Bearer authentication (`401` if absent):** `GET /api/consent`, `/api/consent/enroll`, `/api/consent/voice`, `/api/user-memory/**`, `/api/asset-rights/**`, `/api/royalties/**`, `/api/client-applications/**`, `/api/source-tags/**`, and `/api/exfiltration/**` validate and forward `Authorization: Bearer <token>`.
- **Routes with optional Bearer auth and service-credential fallback:** `POST`/`PATCH /api/consent`, `GET /api/alerts`, `GET /api/alerts/stats`, and `/api/audit-log/**` forward `Authorization` when present, but fall back to shared `x-api-key` and `x-api-secret` (`getBackendHeaders()`) when `Authorization` is omitted.
- **Service-credential routes without user Bearer forwarding:** `/api/clone-detection`, `/api/training-authorization`, `/api/behavioral-memory/**`, `POST /api/alerts` (trigger), and `PATCH /api/alerts/[alertId]/read` authenticate to the backend using server-side `x-api-key` and `x-api-secret` without forwarding a user Bearer token (`app/api/v1/auth/login` and `/signup` are public credential-submission endpoints).

> **Security hardening notes:** `POST`/`PATCH /api/consent`, `/api/alerts`, and `/api/audit-log/**` falling back to shared service credentials when `Authorization` is absent requires security hardening so user-scoped operations consistently enforce user authorization. Additionally, `app/api/training-authorization/route.ts` still contains hardcoded fallback literals for `DIRF_API_KEY` / `DIRF_API_SECRET` when env vars are unset and defaults its fallback URL to port `5000` instead of `5001`. Always configure `DIRF_BACKEND_URL`, `DIRF_API_KEY`, and `DIRF_API_SECRET` explicitly in `.env.local`.

---

## 10. Core Aegis Workflow

1. **Identity Enrollment (`/consent`):** A signed-in user uploads or records an audio sample. `POST /api/consent/enroll` processes the uploaded audio transiently (via `multer.memoryStorage()` and FastAPI `UploadFile` to `/embed`) to compute a 192-dim speaker embedding via the Python service, and persists only the embedding on `IdentitySubject` rather than saving the raw audio recording.
2. **Scoped Consent (`/consent`, `PermissionDrawer`):** The user toggles granular permissions (`allowVoiceVerification`, `allowAiTraining`, `allowCommercialUse`) and expiry duration; the backend records the consent and issues a signed consent JWT receipt.
3. **Voice / Text Use Request (`/ownership-tag`, `/training-authorization`):**
   - Voice verification (`POST /api/clone-detection`) uploads audio to match against enrolled voiceprints and evaluate voice consent.
   - AI training authorization (`POST /api/training-authorization`) checks training consent, expiry, reaffirmation age, and `IdentitySubject.dataCapturedAt` freshness.
   - *(Note: Backend `/api/text-verify` endpoints exist, but there is currently no dedicated text verification screen in `DIRF-FRONTEND`.)*
4. **Identity & Consent Verification:** The backend computes cosine similarity against enrolled `pgvector` embeddings and checks active consent records. Note that the current SQL candidate search (`findClosestVoiceSubject`) filters for subjects with active `allowVoiceVerification` consent (`status = 'granted'`, `allowVoiceVerification = true`, `revokedAt IS NULL`, non-expired). Consequently, revoked, expired, or non-consented enrolled subjects may be excluded from candidate matching and produce no candidate / `ALLOW` (`match=false`) rather than matching to `DENY` — a behavior that requires security review.
5. **Decision Output (`ALLOW` / `BORDERLINE` / `DENY`):** `classifyVoiceDecision` evaluates similarity against backend thresholds (`match: 0.82`, `borderline: 0.75`):
   - Similarity below `0.75`: `ALLOW` (`match=false`).
   - Similarity from `0.75` up to (but not including) `0.82`: `BORDERLINE`.
   - Similarity of `0.82` or higher: `ALLOW` when valid voice consent exists; otherwise `DENY`, subject to the SQL candidate-search filtering noted above.
6. **Audit, Transparency, and Alerts (`/dashboard`, `/alerts`):** Decisions and mutations append to the backend hash-chained `AuditLogs` and `DataAccessLogs`, trigger security alerts on borderline/denied matches, and feed Module 13 exfiltration burst detection.
7. **Royalty Recording (`/royalties`, `/asset-rights`):** Commercial usage requests against commercial-enabled client apps with an active `allowCommercialUse` asset-rights policy and valid `Idempotency-Key` create pending royalty ledger entries.
8. **Revoke, Export, and Delete (`/user-memory`, `PermissionDrawer`):** Users can revoke consent (`PATCH /api/consent`), export their data (`GET /api/user-memory/me/export`), or submit irreversible account data deletion (`POST /api/user-memory/me/deletion-requests`).

---

## 11. Main Frontend Screens

| Screen | Route Path | Purpose |
|---|---|---|
| Dashboard | `/dashboard` | Identity protection summary, active permissions, 24h metrics, hash-chain verification, and forensic audit/mutation logs. |
| Consent & Enrollment | `/consent` | 4-step voiceprint enrollment and initial scoped consent wizard. |
| Alerts & Exfiltration | `/alerts` | Security alerts viewer and (for `staff`/`admin` roles) Module 13 Exfiltration threats, burst simulation, and client reactivation. |
| Asset Rights | `/asset-rights` | Module 10 policy management (resale, transfer, royalty requirement), permission checks, enforcement tests, and policy audit trail. |
| Behavioral Memory | `/behavioral-memory` | Module 5 voice similarity drift history, rolling baseline, and filterable drift levels (`stable`, `moderate`, `high`, `baseline`). |
| Ownership Tag & Verification | `/ownership-tag` | Voice clone verification upload and custom provenance / source ownership registration inspired by C2PA concepts (browser Web Crypto SHA-256 `contentHash`, `parentTagId` lineage links, history, and field redaction; without C2PA JUMBF manifests or cryptographic signing). |
| Royalties | `/royalties` | Module 8 royalty ledger summary/records and admin-only settlement and commercial-access toggles. |
| Training Authorization | `/training-authorization` | Module 7 AI training authorization gate check with failure-reason explanations. |
| User Memory | `/user-memory` | Module 6 user profile summary, consent status/drawer trigger, JSON data export, and confirmed deletion workflow. |

Public auth routes also include `/login`, `/signup`, `/forgot-password` (placeholder UI), and `/` (redirects to `/signup`).

---

## 12. Testing and Quality Checks

Run quality checks from `dirf-frontend/`:

```bash
# Clean dependency installation
npm ci

# ESLint
npm run lint

# TypeScript type checking
npx tsc --noEmit

# Production build
npm run build
```

### CI Workflow & Test Runner Status
[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs on pushes and pull requests to `main` using Node.js `20` and executes `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build`.

> **Testing configuration gap:** Although `dirf-frontend/__tests__/` (`auth-session.test.tsx`, `consent-workflow.test.tsx`, `ui-states.test.tsx`), `vitest.config.ts`, and `vitest.setup.ts` exist in the repository—and `.github/workflows/ci.yml` invokes `npm test`—the current `dirf-frontend/package.json` lacks a `"test"` script and the required Vitest / Testing Library dependencies. In addition, `dirf-frontend/package-lock.json` still contains Vitest-related entries (`vitest`, `@vitejs/plugin-react`) that are absent from `package.json`. Until the test script and dependencies are aligned in `package.json`, `npm test` cannot run.

---

## 13. Authentication and Security Notes

- **Current Authentication Flow:** `/api/v1/auth/login` and `/api/v1/auth/signup` return a signed 8-hour login JWT and user metadata from `DIRF-BACKEND`. The frontend stores the token in Zustand memory (`useAppStore`) and mirrors it to `localStorage` (`rememberMe=true` or signup) or `sessionStorage` (`rememberMe=false` on login) under `accessToken`. Client components send `Authorization: Bearer <token>` to Next.js API routes.
- **Known Web Storage JWT Risk:** Because `accessToken` is stored in `localStorage`/`sessionStorage`, any XSS vulnerability can read the Bearer JWT. In addition, there is no token refresh endpoint or client-side expiration check prior to API calls, and some pages do not automatically clear storage on HTTP `401`.
- **`HttpOnly` Cookie Status:** Migrating session tokens into server-set `HttpOnly` cookies at the Next.js BFF layer is **recommended** by the security review, but is **NOT yet implemented**.
- **Server-Side API Credentials:** Shared client credentials (`DIRF_API_KEY`, `DIRF_API_SECRET`) must remain strictly in server-side `.env.local` / runtime environment variables and must never be exposed to client components.
- **Consent & Authorization Checks:** Backend endpoints enforce fail-closed ownership checks (`IdentitySubject.userId === req.actor.id` for source ownership, consent, user memory, and asset rights) and role checks (`staff`/`admin` for exfiltration controls, `admin` for royalty settlement). Some frontend proxy routes (`/api/alerts`, `/api/audit-log`, and `POST`/`PATCH /api/consent` when `Authorization` is omitted) still fall back to service headers; tightening those proxies is part of the planned security hardening.
- **Demo / Local Fallbacks:** `AEGIS_DEMO_AUTH_ENABLED` and `AEGIS_LOCAL_CONSENT_FALLBACK` (along with ephemeral in-memory audit fallbacks) are strictly for isolated local development when the backend is offline. They must **never** be enabled in production or cited as production security evidence.

---

## 14. Known Limitations

- **Biometric & Clone Detection Accuracy Not Formally Benchmarked:** Voice verification currently uses cosine similarity over speaker embeddings (`speechbrain/spkrec-ecapa-voxceleb`) against fixed thresholds (`0.82` match / `0.75` borderline). Similarity alone does **not** establish anti-spoofing or synthetic-clone detection accuracy; formal evaluation across **genuine, impostor, replay, and synthetic-clone** datasets reporting **FAR, FRR, and EER** is required before making biometric accuracy claims.
- **Voice Candidate Filtering for Revoked/Non-Consented Subjects:** `findClosestVoiceSubject` pre-filters SQL candidate search to subjects with active `allowVoiceVerification` consent, so revoked, expired, or non-consented enrolled voices may return no candidate / `ALLOW` (`match=false`) instead of `DENY`; this behavior requires security review.
- **Custom Provenance Schema (No Native C2PA Signing):** Source Ownership stores custom database records inspired by C2PA concepts (SHA-256 `contentHash` and `parentTagId` lineage links); actual C2PA JUMBF manifests and cryptographic C2PA assertion signing are not implemented.
- **Auth Token Storage:** `HttpOnly` cookie session storage, CSRF protection, and unified `401` session clearing are not yet implemented.
- **Testing & Lockfile Configuration Gap:** `vitest`, Testing Library dependencies, and the `"test"` script are absent from `dirf-frontend/package.json` even though `__tests__/*.test.tsx` files, `vitest.config.ts`, `package-lock.json` Vitest entries, and CI's `npm test` step are present.
- **Text Verification UI Not Implemented:** Backend `/api/text-verify` routes exist, but `DIRF-FRONTEND` currently has no text verification page or `/api/text-verify` proxy.
- **Forgot Password Placeholder:** `/forgot-password` is a UI-only form pending backend account recovery endpoints.
- **Simulated Financial & Transfer Settlement:** Module 10 `resale`/`transfer` enforcement tests authorize and log decisions without executing real asset transfers or payments; Module 8 `paid` royalty status updates ledger records without a payment processor integration.

---

## 15. Development Guidelines

1. Branch from `main`, work inside `dirf-frontend/`, and install dependencies with `npm ci` or `npm install` (keep `package-lock.json` as the single lockfile).
2. Never commit `.env`, `.env.local`, API keys, JWTs, or database connection strings.
3. Keep all backend credentials (`DIRF_API_KEY`, `DIRF_API_SECRET`, signing secrets) restricted to Next.js Route Handlers (`app/api/**`) and server environment variables.
4. Before opening a Pull Request, run all available quality checks from `dirf-frontend/`:
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```
   *(Also run `npm test` once Vitest and the `"test"` script are configured in `package.json`.)*
