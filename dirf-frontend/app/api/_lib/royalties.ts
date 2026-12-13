import { NextRequest, NextResponse } from "next/server";
import {
  getBackendHeaders,
  getBackendUrl,
  getErrorMessage,
  isRecord,
  readJsonResponse,
} from "./backend";

type ProxyMethod = "GET" | "PATCH";

export async function proxyRoyaltyRequest(
  request: NextRequest,
  backendPath: string,
  method: ProxyMethod,
  includeBody = false,
) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ") || !authorization.slice(7).trim()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: string | undefined;
  if (includeBody) {
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json({ error: "A valid JSON body is required." }, { status: 400 });
    }
    if (!isRecord(payload)) {
      return NextResponse.json({ error: "Request payload must be a JSON object." }, { status: 400 });
    }
    body = JSON.stringify(payload);
  }

  try {
    const response = await fetch(getBackendUrl(backendPath), {
      method,
      headers: {
        ...getBackendHeaders(includeBody),
        Authorization: authorization,
      },
      ...(body !== undefined ? { body } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const data = await readJsonResponse(response);
    return NextResponse.json(
      data ?? { error: "Royalty service returned an empty response." },
      { status: response.status },
    );
  } catch (error: unknown) {
    console.error("Royalty proxy error:", getErrorMessage(error, "Unknown backend error."));
    return NextResponse.json({ error: "Royalty service is unavailable." }, { status: 503 });
  }
}
