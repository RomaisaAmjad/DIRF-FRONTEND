import { NextRequest, NextResponse } from "next/server";
import { setLatestServerPermissions } from "../_lib/auditStore";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.DIRF_BACKEND_URL ||
  "http://127.0.0.1:5000";
const API_KEY = process.env.DIRF_API_KEY || "key-1787789651067";
const API_SECRET = process.env.DIRF_API_SECRET || "verification-secret";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const response = await fetch(`${BACKEND_URL}/api/consent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "x-api-secret": API_SECRET,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => ({ error: "Invalid response from consent service" }));
    return NextResponse.json(
      response.ok ? { success: true, source: "backend", record: data } : data,
      { status: response.status }
    );
  } catch {
    return NextResponse.json({ error: "Unable to connect to the consent service" }, { status: 503 });
  }
}

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in to load your consent" }, { status: 401 });
  }

  try {
    const response = await fetch(`${BACKEND_URL}/api/consent/me`, {
      headers: { authorization },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => ({ error: "Invalid response from consent service" }));
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ error: "Unable to connect to the consent service" }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { consentId, action = "revoke", permissions } = body;

    if (!consentId) {
      return NextResponse.json({ error: "Consent ID is required" }, { status: 400 });
    }

    const endpoint = action === "revoke"
      ? `${BACKEND_URL}/api/consent/${encodeURIComponent(consentId)}/revoke`
      : `${BACKEND_URL}/api/consent/${encodeURIComponent(consentId)}`;
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": API_KEY,
        "x-api-secret": API_SECRET,
      },
      body: action === "revoke" ? undefined : JSON.stringify(permissions),
      signal: AbortSignal.timeout(15000),
    });

    const data = await response.json().catch(() => ({ error: "Invalid response from consent service" }));
    if (response.ok && data.record?.status) {
      const record = data.record;
      setLatestServerPermissions({
        voice: record.status === "granted" && Boolean(record.allowVoiceVerification),
        ai: record.status === "granted" && Boolean(record.allowAiTraining),
        comm: record.status === "granted" && Boolean(record.allowCommercialUse),
        status: record.status,
      });
    }
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "Unable to connect to the consent service" },
      { status: 503 }
    );
  }
}

