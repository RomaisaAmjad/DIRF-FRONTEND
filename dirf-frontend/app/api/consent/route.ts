import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getLatestServerPermissions,
  recordAuditAndMutation,
  setLatestServerPermissions,
} from "../_lib/auditStore";
import {
  getBackendUrl,
  isRecord,
  readJsonResponse,
} from "../_lib/backend";
import { isLocalConsentFallbackEnabled } from "../../lib/fallbacks";

const CONSENT_BACKEND_TIMEOUT_MS = 15000;

function isTimeoutError(error: unknown) {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

function backendFailureResponse(error: unknown) {
  if (isTimeoutError(error)) {
    return NextResponse.json(
      { success: false, error: "Consent service timed out while processing your request. Please try again." },
      { status: 504 },
    );
  }
  return NextResponse.json(
    { success: false, error: "Consent service is unavailable. Please try again later." },
    { status: 503 },
  );
}

function permissionsFromBody(body: Record<string, unknown>) {
  return {
    voice: body.allowVoiceVerification === true,
    ai: body.allowAiTraining === true,
    comm: body.allowCommercialUse === true,
  };
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ success: false, error: "Sign in to manage consent." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "A valid JSON body is required." }, { status: 400 });
  }
  if (!isRecord(body)) {
    return NextResponse.json({ success: false, error: "Consent payload must be a JSON object." }, { status: 400 });
  }

  const permissions = permissionsFromBody(body);
  const fullName = typeof body.fullName === "string" ? body.fullName : "Alex Morgan";
  const email = typeof body.email === "string" ? body.email : "alex.morgan@company.com";
  const subjectId = typeof body.subjectId === "string" ? body.subjectId : "";
  if (!subjectId) {
    return NextResponse.json({ success: false, error: "A valid subject ID is required." }, { status: 400 });
  }

  const requestedExpiry = typeof body.expiresAt === "string" ? new Date(body.expiresAt) : null;
  const expiresAt = requestedExpiry && !Number.isNaN(requestedExpiry.getTime())
    ? requestedExpiry.toISOString()
    : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const response = await fetch(getBackendUrl("/api/consent"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authorization },
      body: JSON.stringify({
        subjectId,
        allowVoiceVerification: permissions.voice,
        allowAiTraining: permissions.ai,
        allowCommercialUse: permissions.comm,
        expiresAt,
      }),
      signal: AbortSignal.timeout(CONSENT_BACKEND_TIMEOUT_MS),
      cache: "no-store",
    });
    const backendResult = await readJsonResponse(response);

    if (!response.ok) {
      return NextResponse.json(
        isRecord(backendResult)
          ? backendResult
          : { success: false, error: `Consent was rejected (${response.status}).` },
        { status: response.status },
      );
    }
    if (!isRecord(backendResult)) {
      return NextResponse.json(
        { success: false, error: "Consent service returned an invalid response." },
        { status: 502 },
      );
    }

    setLatestServerPermissions({ ...permissions, status: "granted" });
    return NextResponse.json({ success: true, source: "backend", record: backendResult });
  } catch (error: unknown) {
    console.warn("Consent backend request failed.");
    if (!isLocalConsentFallbackEnabled()) return backendFailureResponse(error);
  }

  const secret = process.env.AEGIS_CONSENT_SIGNING_SECRET;
  if (!isLocalConsentFallbackEnabled() || !secret) return backendFailureResponse(null);

  const consentId = crypto.randomUUID();
  const jti = crypto.randomUUID();
  const now = new Date().toISOString();
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      jti,
      sub: subjectId,
      name: fullName,
      email,
      scope: "voice_clone:verify,ai_training:gate,commercial:license",
      allowVoiceVerification: permissions.voice,
      allowAiTraining: permissions.ai,
      allowCommercialUse: permissions.comm,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60,
    }),
  ).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
  const fallbackRecord = {
    id: consentId,
    subjectId,
    fullName,
    email,
    status: "granted",
    allowVoiceVerification: permissions.voice,
    allowAiTraining: permissions.ai,
    allowCommercialUse: permissions.comm,
    grantedAt: now,
    expiresAt,
    jwtToken: `${header}.${payload}.${signature}`,
    jwtJti: jti,
  };

  recordAuditAndMutation({
    action: "consent.granted",
    entityId: consentId,
    actorType: "identity_subject",
    actorId: subjectId,
    details: {
      status: "granted",
      allowVoiceVerification: permissions.voice,
      allowAiTraining: permissions.ai,
      allowCommercialUse: permissions.comm,
      jwtJti: jti,
    },
    operation: "INSERT",
    newData: fallbackRecord,
  });
  setLatestServerPermissions({ ...permissions, status: "granted" });

  return NextResponse.json({ success: true, source: "aegis_gateway_fallback", record: fallbackRecord });
}

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in to load your consent." }, { status: 401 });
  }

  try {
    const response = await fetch(getBackendUrl("/api/consent/me"), {
      headers: { Authorization: authorization },
      cache: "no-store",
      signal: AbortSignal.timeout(CONSENT_BACKEND_TIMEOUT_MS),
    });
    const data = await readJsonResponse(response);
    if (response.ok && isRecord(data) && isRecord(data.latestPermissions)) {
      const latest = data.latestPermissions;
      setLatestServerPermissions({
        voice: latest.voice === true,
        ai: latest.ai === true,
        comm: latest.comm === true,
        status: typeof latest.status === "string" ? latest.status : "granted",
      });
    }
    return NextResponse.json(
      isRecord(data)
        ? { ...data, source: "backend" }
        : data ?? { error: "Consent service returned an invalid response." },
      { status: response.status },
    );
  } catch (error: unknown) {
    console.error("Consent GET backend request failed.");
    if (!isLocalConsentFallbackEnabled()) return backendFailureResponse(error);
  }

  return NextResponse.json({
    source: "local",
    subjectId: null,
    record: null,
    latestPermissions: getLatestServerPermissions() || {
      voice: false,
      ai: false,
      comm: false,
      status: "none",
    },
  });
}

export async function PATCH(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ success: false, error: "Sign in to manage consent." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "A valid JSON body is required." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.consentId !== "string" || !body.consentId) {
    return NextResponse.json({ success: false, error: "Consent ID is required." }, { status: 400 });
  }

  const action = body.action === "revoke" ? "revoke" : "update";
  const requestedPermissions = isRecord(body.permissions) ? body.permissions : {};
  const permissions = action === "revoke"
    ? { voice: false, ai: false, comm: false }
    : {
        voice: requestedPermissions.allowVoiceVerification === true,
        ai: requestedPermissions.allowAiTraining === true,
        comm: requestedPermissions.allowCommercialUse === true,
      };
  const status = action === "revoke" ? "revoked" : "granted";
  const permissionChanges: Record<string, unknown> = {
    allowVoiceVerification: permissions.voice,
    allowAiTraining: permissions.ai,
    allowCommercialUse: permissions.comm,
  };
  if (typeof body.expiresAt === "string" && body.expiresAt.trim() !== "") {
    permissionChanges.expiresAt = body.expiresAt.trim();
  }
  const newData = { status, ...permissionChanges };
  const endpoint = action === "revoke"
    ? `/api/consent/${encodeURIComponent(body.consentId)}/revoke`
    : `/api/consent/${encodeURIComponent(body.consentId)}`;

  try {
    const response = await fetch(getBackendUrl(endpoint), {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: authorization },
      body: action === "revoke" ? undefined : JSON.stringify(permissionChanges),
      signal: AbortSignal.timeout(CONSENT_BACKEND_TIMEOUT_MS),
      cache: "no-store",
    });
    const backendResult = await readJsonResponse(response);

    if (!response.ok) {
      return NextResponse.json(
        isRecord(backendResult)
          ? backendResult
          : { success: false, error: `Consent update was rejected (${response.status}).` },
        { status: response.status },
      );
    }
    if (!isRecord(backendResult)) {
      return NextResponse.json(
        { success: false, error: "Consent service returned an invalid response." },
        { status: 502 },
      );
    }

    setLatestServerPermissions({ ...permissions, status });
    return NextResponse.json({ success: true, source: "backend", record: backendResult });
  } catch (error: unknown) {
    console.warn("Consent PATCH backend request failed.");
    if (!isLocalConsentFallbackEnabled()) return backendFailureResponse(error);
  }

  if (!isLocalConsentFallbackEnabled()) return backendFailureResponse(null);

  setLatestServerPermissions({ ...permissions, status });
  recordAuditAndMutation({
    action: action === "revoke" ? "consent.revoked" : "consent.updated",
    entityId: body.consentId,
    actorType: "identity_subject",
    actorId: body.consentId,
    details: { status, permissions: newData },
    operation: "UPDATE",
    oldData: { status: "granted" },
    newData,
  });

  return NextResponse.json({
    success: true,
    source: "local_state",
    record: { id: body.consentId, status, ...(action === "revoke" ? { revokedAt: new Date().toISOString() } : {}) },
  });
}
