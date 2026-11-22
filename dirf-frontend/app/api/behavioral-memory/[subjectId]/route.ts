import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.DIRF_BACKEND_URL || "http://localhost:5000";
const API_KEY = process.env.DIRF_API_KEY || "key-1787789651067";
const API_SECRET = process.env.DIRF_API_SECRET || "verification-secret";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ subjectId: string }> }
) {
  try {
    const { subjectId } = await params;

    if (!subjectId) {
      return NextResponse.json(
        { error: "subjectId path parameter is required" },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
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
        "x-api-key": API_KEY,
        "x-api-secret": API_SECRET,
      },
    });

    const data = await response.json().catch(() => ({}));

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Behavioral memory path proxy error:", error);

    return NextResponse.json(
      { error: "Unable to connect to DIRF backend" },
      { status: 500 }
    );
  }
}
