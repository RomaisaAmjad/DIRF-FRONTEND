import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "../../../_lib/backend";

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
  }

  try {
    const response = await fetch(getBackendUrl("/api/user-memory/me/export"), {
      method: "GET",
      headers: { Authorization: authorization },
      signal: AbortSignal.timeout(30000),
      cache: "no-store",
    });

    if (!response.ok) {
      const data = await readJsonResponse(response);
      return NextResponse.json(
        isRecord(data) ? data : { success: false, error: `Export request failed (${response.status}).` },
        { status: response.status },
      );
    }

    const bodyText = await response.text();
    const headers = new Headers();
    headers.set("Content-Type", response.headers.get("content-type") || "application/json; charset=utf-8");
    const disposition = response.headers.get("content-disposition");
    if (disposition) {
      headers.set("Content-Disposition", disposition);
    }

    return new NextResponse(bodyText, { status: response.status, headers });
  } catch (error: unknown) {
    const isTimeout = error instanceof DOMException && error.name === "TimeoutError";
    return NextResponse.json(
      {
        success: false,
        error: isTimeout
          ? "Data export request timed out."
          : getErrorMessage(error, "Unable to reach data export service."),
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
