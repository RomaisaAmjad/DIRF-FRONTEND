import { NextResponse } from "next/server";
import { getMutationLedger } from "../../_lib/auditStore";

const BACKEND_URL = process.env.DIRF_BACKEND_URL || "http://localhost:5000";

export async function GET() {
  try {
    // 1. Try real backend first if running
    try {
      const response = await fetch(`${BACKEND_URL}/api/audit-log/data-access`, {
        cache: "no-store",
        signal: AbortSignal.timeout(2000),
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.logs) && data.logs.length > 0) {
          return NextResponse.json(data);
        }
      }
    } catch {
      // Backend not running on port 5000, fall through
    }

    // 2. Return resilient session mutation logs
    const sessionMutations = getMutationLedger();
    return NextResponse.json({
      count: sessionMutations.length,
      logs: sessionMutations,
    });
  } catch (error: any) {
    return NextResponse.json({
      count: 0,
      logs: [],
      error: error.message,
    });
  }
}
