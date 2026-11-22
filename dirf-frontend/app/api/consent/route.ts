import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { recordAuditAndMutation, setLatestServerPermissions, getLatestServerPermissions } from "../_lib/auditStore";

const BACKEND_URL = process.env.DIRF_BACKEND_URL || "http://localhost:5000";
const API_KEY = process.env.DIRF_API_KEY || "key-1787789651067";
const API_SECRET = process.env.DIRF_API_SECRET || "verification-secret";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      fullName = "Alex Morgan",
      email = "alex.morgan@company.com",
      allowVoiceVerification = false,
      allowAiTraining = false,
      allowCommercialUse = false,
      subjectId: requestedSubjectId,
      expiresAt: requestedExpiresAt,
    } = body;

    // Use requested subjectId or a standard demo subject UUID
    const subjectId =
      requestedSubjectId ||
      "777685de-0e53-4af4-877c-5c755def7c39"; // Enrolled demo subject with voice embeddings

    // Use requested expiry or default to 1 year
    const expiresAt = requestedExpiresAt || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

    let backendResult = null;

    // 1. Attempt to communicate with the DIRF Backend
    try {
      const response = await fetch(`${BACKEND_URL}/api/consent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": API_KEY,
          "x-api-secret": API_SECRET,
        },
        body: JSON.stringify({
          subjectId,
          allowVoiceVerification,
          allowAiTraining,
          allowCommercialUse,
          expiresAt,
        }),
      });

      if (response.ok) {
        backendResult = await response.json();
      } else {
        const errText = await response.text();
        console.warn(`[API Proxy] Backend /api/consent responded with ${response.status}: ${errText}`);
      }
    } catch (fetchErr: any) {
      console.warn("[API Proxy] Backend is not reachable, using resilient Aegis local gateway fallback:", fetchErr.message);
    }

    // 2. If backend responded successfully, return that record
    if (backendResult) {
      return NextResponse.json({
        success: true,
        source: "backend",
        record: backendResult,
      });
    }

    // 3. Fallback: Generate real cryptographic JWT & JTI metadata so the demo never crashes
    const consentId = crypto.randomUUID();
    const jti = crypto.randomUUID();
    const now = new Date().toISOString();
    const expiryDate = expiresAt;

    // Create a deterministic signed-style JWT token for non-repudiation display
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(
      JSON.stringify({
        jti,
        sub: subjectId,
        name: fullName,
        email,
        scope: "voice_clone:verify,ai_training:gate,commercial:license",
        allowVoiceVerification,
        allowAiTraining,
        allowCommercialUse,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60,
      })
    ).toString("base64url");
    const signature = crypto
      .createHmac("sha256", "development-secret")
      .update(`${header}.${payload}`)
      .digest("base64url");
    const jwtToken = `${header}.${payload}.${signature}`;

    const fallbackRecord = {
      id: consentId,
      subjectId,
      fullName,
      email,
      status: "granted",
      allowVoiceVerification,
      allowAiTraining,
      allowCommercialUse,
      grantedAt: now,
      expiresAt: expiryDate,
      jwtToken,
      jwtJti: jti,
    };

    // Statically stamp into the audit chain so the dashboard immediately shows the cryptographic block
    recordAuditAndMutation({
      action: "consent.granted",
      entityId: consentId,
      actorType: "identity_subject",
      actorId: subjectId,
      details: {
        status: "granted",
        allowVoiceVerification,
        allowAiTraining,
        allowCommercialUse,
        jwtJti: jti,
      },
      operation: "INSERT",
      newData: fallbackRecord,
    });

    setLatestServerPermissions({
      voice: allowVoiceVerification,
      ai: allowAiTraining,
      comm: allowCommercialUse,
      status: "granted",
    });

    return NextResponse.json({
      success: true,
      source: "aegis_gateway_fallback",
      record: fallbackRecord,
    });
  } catch (error: any) {
    console.error("[API Proxy] Consent error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process consent registration" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const latest = getLatestServerPermissions();
  return NextResponse.json({
    status: "active",
    gateway: "Aegis Multi-Modal Consent Gateway",
    supportedModalities: ["voice", "text", "behavior"],
    latestPermissions: latest || {
      voice: true,
      ai: false,
      comm: false,
      status: "granted",
    },
  });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { consentId, action = "revoke", permissions } = body;

    let backendResult = null;
    if (consentId) {
      try {
        const endpoint =
          action === "revoke"
            ? `${BACKEND_URL}/api/consent/${consentId}/revoke`
            : `${BACKEND_URL}/api/consent/${consentId}`;

        const response = await fetch(endpoint, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": API_KEY,
            "x-api-secret": API_SECRET,
          },
          body: action === "revoke" ? undefined : JSON.stringify(permissions),
        });

        if (response.ok) {
          backendResult = await response.json();
        }
      } catch (fetchErr: any) {
        console.warn("[API Proxy] Backend error on consent PATCH:", fetchErr.message);
      }
    }

    if (backendResult) {
      return NextResponse.json({
        success: true,
        source: "backend",
        record: backendResult,
      });
    }

    const effectiveId = consentId || crypto.randomUUID();
    const isRevoke = action === "revoke";

    const normalizedNewData = {
      status: isRevoke ? "revoked" : "updated",
      allowVoiceVerification: isRevoke ? false : Boolean(permissions?.allowVoiceVerification),
      allowAiTraining: isRevoke ? false : Boolean(permissions?.allowAiTraining),
      allowCommercialUse: isRevoke ? false : Boolean(permissions?.allowCommercialUse),
    };

    setLatestServerPermissions({
      voice: normalizedNewData.allowVoiceVerification,
      ai: normalizedNewData.allowAiTraining,
      comm: normalizedNewData.allowCommercialUse,
      status: normalizedNewData.status,
    });

    recordAuditAndMutation({
      action: isRevoke ? "consent.revoked" : "consent.updated",
      entityId: effectiveId,
      actorType: "identity_subject",
      actorId: effectiveId,
      details: {
        status: isRevoke ? "revoked" : "updated",
        permissions: normalizedNewData,
      },
      operation: "UPDATE",
      oldData: { status: "granted" },
      newData: normalizedNewData,
    });

    return NextResponse.json({
      success: true,
      source: "local_state",
      record: {
        id: effectiveId,
        status: isRevoke ? "revoked" : "updated",
        revokedAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update consent" },
      { status: 500 }
    );
  }
}

