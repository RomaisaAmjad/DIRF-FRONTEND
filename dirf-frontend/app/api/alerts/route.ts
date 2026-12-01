import { NextRequest, NextResponse } from "next/server";
import { getBackendHeaders, getBackendUrl, getErrorMessage, readJsonResponse } from "../_lib/backend";
import { proxyAlertTrigger } from "../_lib/alerts";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "User ID is required" },
        { status: 400 }
      );
    }

    const backendUrl = `${getBackendUrl("/api/alerts")}?userId=${encodeURIComponent(userId)}`;
    const headers = new Headers(getBackendHeaders(true));
    const authorization = request.headers.get("authorization");
    if (authorization) headers.set("authorization", authorization);

    const response = await fetch(backendUrl, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    const data = await readJsonResponse(response);
    return NextResponse.json(data ?? { success: false, error: "Alert service returned an empty response." }, {
      status: response.status,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error: unknown) {
    const message = getErrorMessage(error, "Unable to connect to the alert service.");
    console.error("Alerts proxy error:", message);
    return NextResponse.json({ success: false, error: "Unable to connect to the alert service." }, { status: 503 });
  }
}

export const POST = proxyAlertTrigger;
