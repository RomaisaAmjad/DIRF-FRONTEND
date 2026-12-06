import { NextRequest, NextResponse } from "next/server";
import { getAuditLedger, verifyAuditLedger } from "../../_lib/auditStore";
import { getBackendHeaders, readJsonResponse } from "../../_lib/backend";
import { buildForwardedBackendUrl } from "../../_lib/auditProxy";

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const headers = authorization ? { Authorization: authorization } : getBackendHeaders(false);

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
  } catch (error: unknown) {
    console.warn("Audit verification backend unavailable:", error);
  }

  const localLogs = getAuditLedger();
  return NextResponse.json({
    source: "local",
    count: localLogs.length,
    ...verifyAuditLedger(localLogs),
  });
}
