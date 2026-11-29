import { NextRequest, NextResponse } from "next/server";
import { getBackendHeaders, getBackendUrl, getErrorMessage, readJsonResponse } from "../../../_lib/backend";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ alertId: string }> }
) {
  try {
    const { alertId } = await context.params;

    if (!alertId) {
      return NextResponse.json(
        { success: false, error: "Alert ID is required" },
        { status: 400 }
      );
    }

    const response = await fetch(getBackendUrl(`/api/alerts/${encodeURIComponent(alertId)}/read`), {
      method: "PATCH",
      headers: getBackendHeaders(true),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    const data = await readJsonResponse(response);

    return NextResponse.json(
      data ?? { success: response.ok, ...(response.ok ? { message: "Alert marked as read" } : { error: "Alert service returned an empty response." }) },
      { status: response.ok ? 200 : response.status },
    );
  } catch (error: unknown) {
    console.error("Mark alert read proxy error:", getErrorMessage(error, "Unknown backend error."));

    return NextResponse.json(
      { success: false, error: "Unable to connect to backend alert service" },
      { status: 503 }
    );
  }
}
