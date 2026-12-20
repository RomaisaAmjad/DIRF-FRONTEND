import { NextRequest, NextResponse } from "next/server";
import {
  getBackendHeaders,
  getBackendUrl,
  getErrorMessage,
  isRecord,
  readJsonResponse,
} from "./backend";

export async function proxySourceTags(
  request: NextRequest,
  backendPath: string,
  method: "GET" | "POST" | "PATCH",
  includeBody = false,
) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !authorization.startsWith("Bearer ") || !authorization.slice(7).trim()) {
    return NextResponse.json(
      { error: "Unauthorized. Please sign in before managing source ownership." },
      { status: 401 },
    );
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
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });

    const data = await readJsonResponse(response);
    return NextResponse.json(
      data ?? { error: `Source ownership service returned ${response.status}.` },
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
            "Source ownership request timed out. Please refresh your ownership history before retrying.",
          timedOut: true,
        },
        { status: 504 },
      );
    }
    console.error("Source ownership proxy error:", getErrorMessage(error, "Unknown backend error."));
    return NextResponse.json(
      { error: "Source ownership service is unavailable." },
      { status: 503 },
    );
  }
}
