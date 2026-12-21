import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, readJsonResponse } from "../_lib/backend";
import { proxyAlertTrigger } from "../_lib/alerts";

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json(
      { success: false, error: "Sign in to load your alerts." },
      { status: 401 }
    );
  }

  try {
    const response = await fetch(getBackendUrl("/api/alerts"), {
      method: "GET",
      headers: { Authorization: authorization },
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
  } catch {
    console.error("Alerts proxy request failed.");
    return NextResponse.json({ success: false, error: "Unable to connect to the alert service." }, { status: 503 });
  }
}

export const POST = proxyAlertTrigger;
