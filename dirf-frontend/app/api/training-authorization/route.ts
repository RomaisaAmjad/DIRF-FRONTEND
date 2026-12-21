import { NextRequest, NextResponse } from "next/server";
import {
  getBackendHeaders,
  getBackendUrl,
  isRecord,
  readJsonResponse,
} from "../_lib/backend";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);

  if (!isRecord(body) || !body.subjectId) {
    return NextResponse.json(
      { error: "subjectId is required in request body" },
      { status: 400 }
    );
  }

  const headers = getBackendHeaders(true);
  if (!headers["x-api-key"] || !headers["x-api-secret"]) {
    console.warn("[Training Authorization Proxy] Service credentials are not configured.");
    return NextResponse.json(
      { error: "Training authorization service credentials are not configured." },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(getBackendUrl("/api/training/authorize"), {
      method: "POST",
      headers,
      body: JSON.stringify({ subjectId: body.subjectId }),
      signal: AbortSignal.timeout(6000),
    });

    const data = (await readJsonResponse(response)) ?? {};

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    console.warn("[Training Authorization Proxy] Backend is unreachable.");

    return NextResponse.json(
      { error: "Unable to connect to DIRF backend" },
      { status: 503 }
    );
  }
}
