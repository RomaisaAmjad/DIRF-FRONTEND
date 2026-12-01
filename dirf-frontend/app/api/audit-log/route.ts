import { NextResponse } from "next/server";
import { getAuditLedger, verifyAuditLedger } from "../_lib/auditStore";
import { getBackendUrl, readJsonResponse } from "../_lib/backend";

export async function GET() {
  try {
    const response = await fetch(getBackendUrl("/api/audit-log"), {
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });

    if (response.ok) {
      const data = await readJsonResponse(response);
      if (data && typeof data === "object" && "logs" in data && Array.isArray(data.logs) && data.logs.length > 0) {
        return NextResponse.json({ ...data, source: "backend" });
      }
    } else {
      console.warn(`Audit backend responded with ${response.status}; using local audit entries.`);
    }
  } catch (error: unknown) {
    console.warn("Audit backend unavailable; using the local audit ledger:", error);
  }

  const sessionLogs = getAuditLedger();
  return NextResponse.json({
    count: sessionLogs.length,
    ...verifyAuditLedger(sessionLogs),
    logs: sessionLogs,
    source: "local",
  });
}
