import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.DIRF_BACKEND_URL || "http://localhost:5000";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const backendUrl = `${BACKEND_URL}/api/alerts/trigger`;

    const response = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to trigger alert";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
