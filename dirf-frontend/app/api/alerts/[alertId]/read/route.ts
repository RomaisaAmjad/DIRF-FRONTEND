import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, readJsonResponse } from "../../../_lib/backend";

async function handleMarkAsRead(
  request: NextRequest,
  context: { params: Promise<{ alertId: string }> },
  method: "PATCH" | "PUT"
) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json(
      { success: false, error: "Sign in to update alerts." },
      { status: 401 }
    );
  }

  try {
    const { alertId } = await context.params;

    if (!alertId) {
      return NextResponse.json(
        { success: false, error: "Alert ID is required" },
        { status: 400 }
      );
    }

    const response = await fetch(getBackendUrl(`/api/alerts/${encodeURIComponent(alertId)}/read`), {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: authorization,
      },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    const data = await readJsonResponse(response);

    return NextResponse.json(
      data ?? { success: response.ok, ...(response.ok ? { message: "Alert marked as read" } : { error: "Alert service returned an empty response." }) },
      { status: response.ok ? 200 : response.status },
    );
  } catch {
    console.error("Mark alert read proxy request failed.");

    return NextResponse.json(
      { success: false, error: "Unable to connect to backend alert service" },
      { status: 503 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ alertId: string }> }
) {
  return handleMarkAsRead(request, context, "PATCH");
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ alertId: string }> }
) {
  return handleMarkAsRead(request, context, "PUT");
}
