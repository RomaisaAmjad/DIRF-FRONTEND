import { NextRequest, NextResponse } from "next/server";
import { getBackendHeaders, getBackendUrl, getErrorMessage, readJsonResponse } from "./backend";

export async function proxyBehavioralMemory(request: NextRequest, pathSubjectId?: string) {
  const { searchParams } = new URL(request.url);
  const subjectId = pathSubjectId || searchParams.get("subjectId");

  if (!subjectId) {
    return NextResponse.json(
      { error: pathSubjectId === undefined ? "subjectId query parameter is required." : "subjectId path parameter is required." },
      { status: 400 },
    );
  }

  const forwardedParams = new URLSearchParams();
  for (const key of ["page", "pageSize", "driftLevel"]) {
    const value = searchParams.get(key);
    if (value) forwardedParams.set(key, value);
  }

  const query = forwardedParams.size ? `?${forwardedParams.toString()}` : "";
  const endpoint = `/api/behavioral-memory/${encodeURIComponent(subjectId)}/drift-history${query}`;

  try {
    const response = await fetch(getBackendUrl(endpoint), {
      method: "GET",
      headers: getBackendHeaders(),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    const data = await readJsonResponse(response);

    return NextResponse.json(data ?? { error: "Behavioral memory service returned an empty response." }, {
      status: response.status,
    });
  } catch (error: unknown) {
    console.error("Behavioral memory proxy error:", getErrorMessage(error, "Unknown backend error."));
    return NextResponse.json({ error: "Behavioral memory service is unavailable." }, { status: 503 });
  }
}
