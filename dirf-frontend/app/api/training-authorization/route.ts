import { NextRequest, NextResponse } from "next/server";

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
      `${process.env.DIRF_BACKEND_URL}/api/training/authorize`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.DIRF_API_KEY || "",
          "x-api-secret": process.env.DIRF_API_SECRET || "",
        },
        body: JSON.stringify({ subjectId: body.subjectId }),
      }
    );

    const data = await response.json().catch(() => ({}));

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Training authorization proxy error:", error);

    return NextResponse.json(
      { error: "Unable to connect to DIRF backend" },
      { status: 500 }
    );
  }
}
