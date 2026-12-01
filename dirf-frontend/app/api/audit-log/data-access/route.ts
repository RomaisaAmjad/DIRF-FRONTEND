import { NextResponse } from "next/server";
import { getMutationLedger } from "../../_lib/auditStore";
import { getBackendUrl, readJsonResponse } from "../../_lib/backend";

export async function GET() {
  try {
    const response = await fetch(getBackendUrl("/api/audit-log/data-access"), {
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });

    if (response.ok) {
      const data = await readJsonResponse(response);
      if (data && typeof data === "object" && "logs" in data && Array.isArray(data.logs) && data.logs.length > 0) {
        return NextResponse.json({ ...data, source: "backend" });
      }
    } else {
      console.warn(`Audit mutation backend responded with ${response.status}; using local mutations.`);
    }
  } catch (error: unknown) {
    console.warn("Audit mutation backend unavailable; using local mutations:", error);
  }

  const sessionMutations = getMutationLedger();
  return NextResponse.json({
    count: sessionMutations.length,
    logs: sessionMutations,
    source: "local",
  });
}
