import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "../../_lib/backend";

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
  }

  try {
    const response = await fetch(getBackendUrl("/api/user-memory/me"), {
      method: "GET",
      headers: { Authorization: authorization },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });

    const data = await readJsonResponse(response);
    if (!response.ok) {
      return NextResponse.json(
        isRecord(data) ? data : { success: false, error: `User memory request failed (${response.status}).` },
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
          ? "User memory request timed out."
          : getErrorMessage(error, "Unable to reach user memory service."),
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
