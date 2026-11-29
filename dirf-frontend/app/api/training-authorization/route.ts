import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.DIRF_BACKEND_URL ||
  "http://127.0.0.1:5000";
const API_KEY = process.env.DIRF_API_KEY || "key-1787789651067";
const API_SECRET = process.env.DIRF_API_SECRET || "verification-secret";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || !body.subjectId) {
      return NextResponse.json(
        { error: "subjectId is required in request body" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/api/training/authorize`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": API_KEY,
          "x-api-secret": API_SECRET,
        },
        body: JSON.stringify({ subjectId: body.subjectId }),
      }
    );

    const data = await response.json().catch(() => ({}));

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to connect to DIRF backend";
    console.warn(`[Training Authorization Proxy] Backend unreachable at ${BACKEND_URL}: ${message}`);

    return NextResponse.json(
      { error: "Unable to connect to DIRF backend" },
      { status: 503 }
    );
  }
}
