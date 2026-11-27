import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.DIRF_BACKEND_URL ||
  "http://127.0.0.1:5000";

export async function GET(request: NextRequest) {
  try {
    const response = await fetch(`${BACKEND_URL}/api/audit-log`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.DIRF_API_KEY || "key-1787789651067",
        "x-api-secret": process.env.DIRF_API_SECRET || "verification-secret",
        ...(request.headers.get("authorization")
          ? { authorization: request.headers.get("authorization")! }
          : {}),
      },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      return NextResponse.json(
        data || { error: `Backend returned status ${response.status}` },
        { status: response.status }
      );
    }

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unable to fetch audit logs";
    console.warn(`[Audit Log Proxy] Backend unreachable at ${BACKEND_URL}: ${message}`);

    return NextResponse.json(
      { error: "Unable to connect to DIRF backend audit log service" },
      { status: 503 }
    );
  }
}
