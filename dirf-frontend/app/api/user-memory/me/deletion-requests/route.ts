import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "../../../_lib/backend";

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "A valid JSON body is required." }, { status: 400 });
  }

  try {
    const response = await fetch(getBackendUrl("/api/user-memory/me/deletion-requests"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: authorization,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
      cache: "no-store",
    });

    const data = await readJsonResponse(response);
    if (!response.ok) {
      return NextResponse.json(
        isRecord(data) ? data : { success: false, error: `Deletion request failed (${response.status}).` },
        { status: response.status },
      );
    }

    return NextResponse.json(data ?? {}, { status: response.status });
  } catch (error: unknown) {
    const isTimeout = error instanceof DOMException && error.name === "TimeoutError";
    return NextResponse.json(
      {
        success: false,
        error: isTimeout
          ? "Deletion request timed out."
          : getErrorMessage(error, "Unable to reach deletion service."),
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
