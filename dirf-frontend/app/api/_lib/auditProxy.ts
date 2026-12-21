import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, isRecord, readJsonResponse } from "./backend";
import { isLocalAuditFallbackEnabled } from "../../lib/fallbacks";

const FORWARDED_PARAMS = ["consentId", "consent_id", "page", "limit"] as const;

export function buildForwardedBackendUrl(request: NextRequest, backendPath: string): string {
  const target = new URL(getBackendUrl(backendPath));
  for (const key of FORWARDED_PARAMS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value !== null && value.trim() !== "") {
      target.searchParams.set(key, value.trim());
    }
  }
  return target.toString();
}

export async function proxyAuditEndpoint(
  request: NextRequest,
  backendPath: string,
  buildFallback: (consentId: string | null, page: number, limit: number) => Record<string, unknown>,
  label: string,
) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in to view audit logs." }, { status: 401 });
  }

  const consentId =
    request.nextUrl.searchParams.get("consentId") ||
    request.nextUrl.searchParams.get("consent_id");
  const page = Math.max(1, Number.parseInt(request.nextUrl.searchParams.get("page") || "1", 10) || 1);
  const limit = Math.max(1, Math.min(100, Number.parseInt(request.nextUrl.searchParams.get("limit") || "10", 10) || 10));

  const headers = { Authorization: authorization };

  try {
    const response = await fetch(buildForwardedBackendUrl(request, backendPath), {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (response.ok) {
      const data = await readJsonResponse(response);
      if (isRecord(data) && Array.isArray(data.logs)) {
        return NextResponse.json({ ...data, source: "backend" });
      }
    } else {
      console.warn(`${label} backend responded with ${response.status}.`);
    }
  } catch {
    console.warn(`${label} backend unavailable.`);
  }

  if (!isLocalAuditFallbackEnabled()) {
    return NextResponse.json(
      { error: "Audit service is unavailable. Process-local fallback is disabled." },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ...buildFallback(consentId, page, limit),
    source: "local",
  });
}
