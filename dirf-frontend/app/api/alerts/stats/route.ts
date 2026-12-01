import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.DIRF_BACKEND_URL ||
  "http://127.0.0.1:5000";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "User ID is required" },
        { status: 400 }
      );
    }

    const backendUrl = `${BACKEND_URL}/api/alerts/stats?userId=${encodeURIComponent(userId)}`;

    const response = await fetch(backendUrl, {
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
      return NextResponse.json(data || {
        success: false,
        error: "Unable to load alert statistics from the backend",
      }, { status: response.status });
    }

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to connect to the backend alert service" },
      { status: 503 }
    );
  }
}
