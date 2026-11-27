import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.DIRF_BACKEND_URL ||
  "http://127.0.0.1:5000";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get("subjectId");

    if (!subjectId) {
      return NextResponse.json(
        { error: "subjectId query parameter is required" },
        { status: 400 }
      );
    }

    const forwardParams = new URLSearchParams();
    const page = searchParams.get("page");
    const pageSize = searchParams.get("pageSize");
    const driftLevel = searchParams.get("driftLevel");

    if (page) forwardParams.set("page", page);
    if (pageSize) forwardParams.set("pageSize", pageSize);
    if (driftLevel) forwardParams.set("driftLevel", driftLevel);

    const queryString = forwardParams.toString() ? `?${forwardParams.toString()}` : "";
    const backendUrl = `${BACKEND_URL}/api/behavioral-memory/${encodeURIComponent(
      subjectId
    )}/drift-history${queryString}`;

    const response = await fetch(backendUrl, {
      method: "GET",
      headers: {
        "x-api-key": process.env.DIRF_API_KEY || "key-1787789651067",
        "x-api-secret": process.env.DIRF_API_SECRET || "verification-secret",
      },
    });

    const data = await response.json().catch(() => ({}));

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.warn(`[Behavioral Memory Proxy] Backend unreachable at ${BACKEND_URL}:`, error);

    return NextResponse.json(
      { error: "Unable to connect to DIRF backend" },
      { status: 503 }
    );
  }
}
