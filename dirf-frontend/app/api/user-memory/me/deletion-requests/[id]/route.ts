import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "../../../../_lib/backend";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ success: false, error: "Deletion request ID is required." }, { status: 400 });
  }

  try {
    const response = await fetch(
      getBackendUrl(`/api/user-memory/me/deletion-requests/${encodeURIComponent(id)}`),
      {
        method: "GET",
        headers: { Authorization: authorization },
        signal: AbortSignal.timeout(20000),
        cache: "no-store",
      },
    );

    const data = await readJsonResponse(response);
    if (!response.ok) {
      return NextResponse.json(
        isRecord(data) ? data : { success: false, error: `Deletion status request failed (${response.status}).` },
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
          ? "Deletion status request timed out."
          : getErrorMessage(error, "Unable to reach deletion service."),
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
