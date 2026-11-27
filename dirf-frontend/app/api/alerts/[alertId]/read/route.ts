import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.DIRF_BACKEND_URL ||
  "http://127.0.0.1:5000";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ alertId: string }> }
) {
  try {
    const { alertId } = await context.params;

    if (!alertId) {
      return NextResponse.json(
        { success: false, error: "Alert ID is required" },
        { status: 400 }
      );
    }

    const backendUrl = `${BACKEND_URL}/api/alerts/${encodeURIComponent(alertId)}/read`;

    const response = await fetch(backendUrl, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.DIRF_API_KEY || "key-1787789651067",
        "x-api-secret": process.env.DIRF_API_SECRET || "verification-secret",
      },
      signal: AbortSignal.timeout(6000),
    });

    const data = await response.json().catch(() => null);

    return NextResponse.json(
      data || { success: response.ok, message: "Alert marked as read" },
      { status: response.status }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unable to mark alert as read";
    console.warn(`[Mark Alert Read Proxy] Backend unreachable at ${BACKEND_URL}: ${message}`);

    return NextResponse.json(
      { success: false, error: "Unable to connect to backend alert service" },
      { status: 503 }
    );
  }
}
