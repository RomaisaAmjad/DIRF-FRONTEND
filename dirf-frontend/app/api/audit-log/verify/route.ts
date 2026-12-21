import { NextRequest, NextResponse } from "next/server";
import { getAuditLedger, verifyAuditLedger } from "../../_lib/auditStore";
import { readJsonResponse } from "../../_lib/backend";
import { buildForwardedBackendUrl } from "../../_lib/auditProxy";
import { isLocalAuditFallbackEnabled } from "../../../lib/fallbacks";

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in to verify audit logs." }, { status: 401 });
  }
  const headers = { Authorization: authorization };

  try {
    const response = await fetch(buildForwardedBackendUrl(request, "/api/audit-log"), {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (response.ok) {
      const data = await readJsonResponse(response);
      if (data && typeof data === "object" && "logs" in data && Array.isArray(data.logs)) {
        if ("chainValid" in data && typeof data.chainValid === "boolean") {
          return NextResponse.json({
            source: "backend",
            count: data.logs.length,
            chainValid: data.chainValid,
            brokenEntryId: "brokenAtId" in data ? data.brokenAtId : null,
            ...("reason" in data && typeof data.reason === "string" ? { error: data.reason } : {}),
          });
        }

        return NextResponse.json({
          source: "backend",
          count: data.logs.length,
          chainValid: null,
          brokenEntryId: null,
          error: "Backend response does not include chain verification.",
        });
      }
    } else {
      console.warn(`Audit verification backend responded with ${response.status}.`);
    }
  } catch {
    console.warn("Audit verification backend unavailable.");
  }

  if (!isLocalAuditFallbackEnabled()) {
    return NextResponse.json(
      { error: "Audit service is unavailable. Process-local fallback is disabled." },
      { status: 503 },
    );
  }

  const localLogs = getAuditLedger();
  return NextResponse.json({
    source: "local",
    count: localLogs.length,
    ...verifyAuditLedger(localLogs),
  });
}
