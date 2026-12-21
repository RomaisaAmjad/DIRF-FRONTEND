import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, readJsonResponse } from "./backend";

export async function proxyBehavioralMemory(request: NextRequest, pathSubjectId?: string) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Sign in to view behavioral memory." },
      { status: 401 },
    );
  }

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
      headers: { Authorization: authorization },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    const data = await readJsonResponse(response);

    return NextResponse.json(data ?? { error: "Behavioral memory service returned an empty response." }, {
      status: response.status,
    });
  } catch {
    console.error("Behavioral memory proxy request failed.");
    return NextResponse.json({ error: "Behavioral memory service is unavailable." }, { status: 503 });
  }
}
