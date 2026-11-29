import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import {
  getLatestServerPermissions,
  recordAuditAndMutation,
  setLatestServerPermissions,
} from "../_lib/auditStore";
import {
  getBackendHeaders,
  getBackendUrl,
  getErrorMessage,
  isRecord,
  readJsonResponse,
} from "../_lib/backend";

const LOCAL_FALLBACK_ENABLED =
  process.env.NODE_ENV !== "production" &&
  process.env.AEGIS_LOCAL_CONSENT_FALLBACK === "true";

function localFallbackUnavailable() {
  return NextResponse.json(
    { success: false, error: "Consent service is unavailable. Please try again later." },
    { status: 503 },
  );
}

function localFallbackSecret() {
  return process.env.AEGIS_CONSENT_SIGNING_SECRET;
}

function permissionsFromBody(body: Record<string, unknown>) {
  return {
    voice: body.allowVoiceVerification === true,
    ai: body.allowAiTraining === true,
    comm: body.allowCommercialUse === true,
  };
}

export async function POST(request: NextRequest) {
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
  const authorization = request.headers.get("authorization");
  const requestedExpiry = typeof body.expiresAt === "string" ? new Date(body.expiresAt) : null;
  const expiresAt = requestedExpiry && !Number.isNaN(requestedExpiry.getTime())
    ? requestedExpiry.toISOString()
    : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const response = await fetch(getBackendUrl("/api/consent"), {
      method: "POST",
      headers: {
        ...getBackendHeaders(true),
        ...(authorization ? { Authorization: authorization } : {}),
      },
      body: JSON.stringify({
        subjectId,
        allowVoiceVerification: permissions.voice,
        allowAiTraining: permissions.ai,
        allowCommercialUse: permissions.comm,
        expiresAt,
      }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    const backendResult = await readJsonResponse(response);

    if (!response.ok) {
      return NextResponse.json(
        isRecord(backendResult) ? backendResult : { success: false, error: `Consent was rejected (${response.status}).` },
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
    console.warn("Consent backend request failed:", getErrorMessage(error, "Unknown backend error."));
  }

  const secret = localFallbackSecret();
  if (!LOCAL_FALLBACK_ENABLED || !secret) return localFallbackUnavailable();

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

export async function GET() {
  return NextResponse.json({
    status: "active",
    gateway: "Aegis Multi-Modal Consent Gateway",
    supportedModalities: ["voice", "text", "behavior"],
    latestPermissions: getLatestServerPermissions() || {
      voice: false,
      ai: false,
      comm: false,
      status: "none",
    },
  });
}

export async function PATCH(request: NextRequest) {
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
  const status = action === "revoke" ? "revoked" : "updated";
  const authorization = request.headers.get("authorization");
  const permissionChanges = {
    allowVoiceVerification: permissions.voice,
    allowAiTraining: permissions.ai,
    allowCommercialUse: permissions.comm,
  };
  const newData = { status, ...permissionChanges };
  const endpoint = action === "revoke"
    ? `/api/consent/${encodeURIComponent(body.consentId)}/revoke`
    : `/api/consent/${encodeURIComponent(body.consentId)}`;

  try {
    const response = await fetch(getBackendUrl(endpoint), {
      method: "PATCH",
      headers: {
        ...getBackendHeaders(true),
        ...(authorization ? { Authorization: authorization } : {}),
      },
      body: action === "revoke" ? undefined : JSON.stringify(permissionChanges),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    const backendResult = await readJsonResponse(response);

    if (!response.ok) {
      return NextResponse.json(
        isRecord(backendResult) ? backendResult : { success: false, error: `Consent update was rejected (${response.status}).` },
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
    console.warn("Consent PATCH backend request failed:", getErrorMessage(error, "Unknown backend error."));
  }

  if (!LOCAL_FALLBACK_ENABLED) return localFallbackUnavailable();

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
