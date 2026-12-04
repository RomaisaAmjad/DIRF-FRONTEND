import { NextRequest, NextResponse } from "next/server";
import {
  getBackendHeaders,
  getBackendUrl,
  getErrorMessage,
  isRecord,
  readJsonResponse,
} from "./backend";

export async function proxyAssetRights(
  request: NextRequest,
  backendPath: string,
  method: "GET" | "POST" | "PATCH",
  includeBody = false,
) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !authorization.startsWith("Bearer ") || !authorization.slice(7).trim()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let bodyString: string | undefined;
  if (includeBody) {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "A valid JSON body is required." }, { status: 400 });
    }
    if (!isRecord(body)) {
      return NextResponse.json({ error: "Request payload must be a JSON object." }, { status: 400 });
    }
    bodyString = JSON.stringify(body);
  }

  try {
    const response = await fetch(getBackendUrl(backendPath), {
      method,
      headers: {
        ...getBackendHeaders(includeBody),
        Authorization: authorization,
      },
      ...(bodyString !== undefined ? { body: bodyString } : {}),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    const data = await readJsonResponse(response);
    return NextResponse.json(
      data ?? { error: "Asset rights service returned an empty response." },
      { status: response.status },
    );
  } catch (error: unknown) {
    console.error("Asset rights proxy error:", getErrorMessage(error, "Unknown backend error."));
    return NextResponse.json(
      { error: "Asset rights service is unavailable." },
      { status: 503 },
    );
  }
}
