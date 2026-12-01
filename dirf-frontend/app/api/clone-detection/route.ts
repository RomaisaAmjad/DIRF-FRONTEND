import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.DIRF_BACKEND_URL ||
  "http://127.0.0.1:5000";
const API_KEY = process.env.DIRF_API_KEY || "key-1787789651067";
const API_SECRET = process.env.DIRF_API_SECRET || "verification-secret";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const isCommercial = formData.get("isCommercial") === "true";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Audio file is required" },
        { status: 400 }
      );
    }

    const backendFormData = new FormData();
    backendFormData.append("file", file, file.name);
    backendFormData.append("isCommercial", String(isCommercial));

    try {
      const response = await fetch(`${BACKEND_URL}/api/clone-detection/verify`, {
        method: "POST",
        headers: {
          "x-api-key": API_KEY,
          "x-api-secret": API_SECRET,
        },
        body: backendFormData,
        cache: "no-store",
        signal: AbortSignal.timeout(120000),
      });

      const backendData = await response.json().catch(() => ({}));
      if (!response.ok) {
        return NextResponse.json(backendData, { status: response.status });
      }
      if (!backendData || !backendData.decision) {
        return NextResponse.json(
          { error: "The voice verification service returned an invalid response" },
          { status: 502 }
        );
      }

      return NextResponse.json(backendData, { status: response.status });
    } catch {
      return NextResponse.json(
        { error: "Unable to connect to the voice verification service" },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Unable to process the voice verification request" },
      { status: 400 }
    );
  }
}
