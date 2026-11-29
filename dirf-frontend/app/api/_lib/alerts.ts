import { NextRequest, NextResponse } from "next/server";
import { getBackendHeaders, getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "./backend";

export async function proxyAlertTrigger(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "A valid JSON body is required." }, { status: 400 });
  }

  if (!isRecord(body)) {
    return NextResponse.json({ success: false, error: "Alert payload must be a JSON object." }, { status: 400 });
  }

  try {
    const response = await fetch(getBackendUrl("/api/alerts/trigger"), {
      method: "POST",
      headers: getBackendHeaders(true),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(6000),
    });
    const data = await readJsonResponse(response);

    return NextResponse.json(
      data ?? { success: false, error: "Alert service returned an empty response." },
      { status: response.status },
    );
  } catch (error: unknown) {
    const message = getErrorMessage(error, "Unable to connect to the alert service.");
    console.error("Alert trigger proxy error:", message);
    return NextResponse.json(
      { success: false, error: "Unable to connect to the alert service." },
      { status: 503 },
    );
  }
}
