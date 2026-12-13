import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "../../_lib/backend";

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in to view exfiltration threats." }, { status: 401 });
  }

  const target = new URL(getBackendUrl("/api/exfiltration/threats"));
  for (const key of ["status", "severity", "clientAppId", "page", "limit"]) {
    const val = request.nextUrl.searchParams.get(key);
    if (val) target.searchParams.set(key, val);
  }

  try {
    const response = await fetch(target.toString(), {
      headers: { Authorization: authorization },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await readJsonResponse(response);
    return NextResponse.json(
      isRecord(data) ? data : { error: `Exfiltration service returned ${response.status}.` },
      { status: response.status },
    );
  } catch (error: unknown) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Exfiltration service is unavailable.") },
      { status: 503 },
    );
  }
}
