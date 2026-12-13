import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "../../_lib/backend";

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Please sign in before updating your voiceprint." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Voice audio upload must use multipart form data." }, { status: 400 });
  }

  const audioFile = formData.get("file");
  if (!(audioFile instanceof File) || audioFile.size === 0) {
    return NextResponse.json({ error: "A non-empty audio file is required." }, { status: 400 });
  }

  try {
    const response = await fetch(getBackendUrl("/api/consent/voice"), {
      method: "POST",
      headers: { Authorization: authorization },
      body: formData,
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });

    const data = await readJsonResponse(response);
    return NextResponse.json(
      isRecord(data) ? data : { error: `Voice update failed (${response.status}).` },
      { status: response.status },
    );
  } catch (error: unknown) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Voice update service is unavailable.") },
      { status: 503 },
    );
  }
}
