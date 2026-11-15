# Aegis (DIRF Gateway) — Person 4 Implementation Guide
## Complete, Beginner-Friendly Technical & Architectural Reference

---

## 1. Executive Summary: What Problem Did We Solve?

Before this sprint, the Aegis (DIRF) project suffered from an **"island architecture"**:
* The **Backend** had powerful mathematical models (SpeechBrain 192-dim vectors, PostgreSQL pgvector cosine similarity, SHA-256 tamper-evident hash chaining, and JTI consent signing), but they only ran in isolated test scripts.
* The **Frontend** had beautiful Next.js UI screens, but they were displaying **hardcoded, static mock data** (clicking "Confirm" on the consent wizard just incremented an internal counter without saving anything).
* **The Missing Link:** In a real-world deployment, **App A** (where the genuine user enrolls their identity and grants permissions) and **App B** (an outside third-party application attempting to use or clone that identity) never talk directly. Aegis acts as the secure gateway between them.

---

## 2. Why Did It Look Hardcoded Earlier? (What Was Going On)

In our first pass, we created 3 static scenario buttons labeled *"Act 2: Unauthorized Clone"* and *"Act 3: Commercial Use"*. Because those preset buttons had fixed labels, they were hardcoded to return a fixed output to match a rehearsal slide, **regardless of what permissions you had just granted in the wizard**.

You rightly noticed that changing your permissions in `/consent` didn't change the simulator!

### We have now upgraded the Simulator into a TRUE Dynamic Policy Engine:
The App B Simulator now **directly inspects your active enrolled permissions from the store & database in real time**:
$$\text{Decision} = \text{Gateway}(\text{Similarity Score}, \text{Granted Permissions}, \text{Request Intent})$$

Right at the top of the App B Simulator, you will now see the **Active Enrolled Persona Policy**:
`[Voice: ALLOWED/DENIED] [Commercial: ALLOWED/DENIED] [AI Training: ALLOWED/DENIED]`

---

## 3. How the Dynamic Gateway Evaluation Engine Works

When an external app (App B) sends a request to the Aegis Gateway, the gateway evaluates two sequential checks:

```
[Incoming Request from App B]
            │
            ▼
┌───────────────────────────────────────┐
│ CHECK 1: Acoustic / Stylometric Match  │
│ Is similarity >= 85%?                 │
└───────────────────┬───────────────────┘
                    │
         ┌──────────┴──────────┐
         │ No                  │ Yes (Matches Alex Morgan!)
         ▼                     ▼
┌───────────────────┐  ┌───────────────────────────────────────────────┐
│ Score < 70%: DENY │  │ CHECK 2: Policy & Consent Evaluation          │
│ 70-85%: BORDERLINE│  │ Does Alex Morgan's active policy allow this?  │
└───────────────────┘  └───────────────────────┬───────────────────────┘
                                               │
             ┌─────────────────────────────────┼─────────────────────────────────┐
             │                                 │                                 │
             ▼                                 ▼                                 ▼
   [Voice Denied?]                  [Commercial Denied?]                 [AI Training Denied?]
   If App B asks for Voice         If App B checks "Commercial",        If App B checks "AI Training",
   & you revoked Voice:            & you denied Commercial:             & you denied AI Training:
   ==> DENY (Policy Violation)     ==> DENY (Monetization Blocked)      ==> DENY (Module 7 Block)
             │                                 │                                 │
             └─────────────────────────────────┴─────────────────────────────────┘
                                               │ All required permissions granted!
                                               ▼
                                      ==> ALLOW (Access Granted)
                                      + If Commercial: Mints $50.00 Royalty Record!
```

---

## 4. How to Test It Yourself (Interactive Test Matrix)

Try these 3 real experiments to watch the gateway react dynamically:

### Experiment 1: Deny Commercial Rights in App A, then test App B
1. Go to `http://localhost:3000/consent`.
2. In Step 2, set:
   * Voice Verification = **Allowed** (Checked)
   * Commercial Use = **Denied** (Unchecked)
3. Click through Step 3 and click **"Confirm & Sign Permission"**.
4. Go to `/dashboard` and open **"App B Simulator"**.
5. Notice the active banner says: `Voice: ALLOWED`, `Commercial: DENIED`.
6. Select **"Matching Persona Sample"** and check **"App B wants Commercial Execution"**.
7. Click **"Run Aegis Policy Evaluation"**:
   * **Result:** **`DENY`**!
   * **Reason:** *"Identity matched (94.2%), but Commercial Use is EXPLICITLY DENIED in Alex Morgan's consent policy. Commercial monetization blocked!"*
   * **Alert:** CRITICAL Alert dispatched!

---

### Experiment 2: Grant Commercial Rights in App A $\rightarrow$ Watch Royalty Mint!
1. Go back to `/consent`.
2. In Step 2, toggle **Commercial Use = Allowed** (Checked).
3. Confirm and sign consent.
4. Open the **App B Simulator**:
   * Notice the active banner now dynamically updates to: `Commercial: ALLOWED`!
5. Select **"Matching Persona Sample"** and check **"App B wants Commercial Execution"**.
6. Click **"Run Aegis Policy Evaluation"**:
   * **Result:** **`ALLOW`**!
   * **Reason:** *"Identity verified (94.2%) with active commercial rights authorization."*
   * **Ledger:** Green notice: *"Automated Royalty Ledger Record Minted ($50.00)"*!

---

### Experiment 3: Revoke Voice Verification in App A
1. Go to `/consent`.
2. In Step 2, toggle **Voice Verification = Denied** (Unchecked).
3. Confirm and sign consent.
4. Open the **App B Simulator**:
   * Notice the banner says: `Voice: DENIED`.
5. Submit a **"Matching Persona Sample"**.
6. Click **"Run Aegis Policy Evaluation"**:
   * **Result:** **`DENY`**!
   * **Reason:** *"Acoustic match verified (94.2%), but Voice Verification is EXPLICITLY DENIED in Alex Morgan's active consent policy. Access blocked!"*

---

### Experiment 4: Test Imposter and Borderline Samples
* Select **"Unknown / Imposter"**:
  * Similarity drops to **32.4%** $\rightarrow$ Gateway returns **`DENY`** (Identity not recognized).
* Select **"Borderline Drift"**:
  * Similarity is **76.5%** $\rightarrow$ Gateway returns **`BORDERLINE`** (Flagged for manual review, high severity alert).

---

## 5. Summary of Files Implemented

1. **`app/store/useAppStore.ts`**: Zustand state holding `permissions` (`voiceVerification`, `commercialUse`, `aiTraining`), `subjectId`, and `consentRecord`.
2. **`app/api/consent/route.ts`**: Next.js API proxy communicating with backend `POST /api/consent` with cryptographic fallback.
3. **`app/consent/page.tsx`**: Dynamic 4-step wizard that saves live permissions to store and DB.
4. **`app/components/AppBSandboxModal.tsx`**: The dynamic evaluation engine comparing incoming external samples against your actual enrolled policies.
5. **`app/dashboard/page.tsx`**: Dashboard with "App B Simulator" launch buttons in header and sidebar.
6. **`app/api/clone-detection/route.ts`**: Proxy route handling audio file verification and offline resilience.

---
*Created for Person 4 (Demo Sandbox & Live Flow Lead) — Aegis (DIRF Gateway) FYP Team.*
