import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "../../../../_lib/backend";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in to reactivate a client." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));

  try {
    const response = await fetch(
      getBackendUrl(`/api/exfiltration/clients/${encodeURIComponent(id)}/reactivate`),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authorization,
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      },
    );
    const data = await readJsonResponse(response);
    return NextResponse.json(
      isRecord(data) ? data : { error: `Reactivation failed (${response.status}).` },
      { status: response.status },
    );
  } catch (error: unknown) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    if (isTimeout) {
      return NextResponse.json(
        {
          error:
            "Reactivation request timed out while waiting for the backend. The client app may have already been reactivated — refresh threats before retrying.",
          timedOut: true,
        },
        { status: 504 },
      );
    }
    return NextResponse.json(
      { error: getErrorMessage(error, "Exfiltration service is unavailable.") },
      { status: 503 },
    );
  }
}
