import { NextRequest, NextResponse } from "next/server";
import {
  getBackendHeaders,
  getBackendUrl,
  getErrorMessage,
  isRecord,
  readJsonResponse,
} from "../_lib/backend";

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "A valid multipart form is required." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Audio file is required." }, { status: 400 });
  }

  const backendFormData = new FormData();
  backendFormData.append("file", file, file.name);
  backendFormData.append("isCommercial", String(formData.get("isCommercial") === "true"));

  const idempotencyKey = request.headers.get("Idempotency-Key");
  const backendHeaders = getBackendHeaders();
  if (idempotencyKey) backendHeaders["Idempotency-Key"] = idempotencyKey;

  const subjectId = formData.get("subjectId");
  if (typeof subjectId === "string" && subjectId) {
    backendFormData.append("subjectId", subjectId);
  }

  try {
    const response = await fetch(getBackendUrl("/api/clone-detection/verify"), {
      method: "POST",
      headers: backendHeaders,
      body: backendFormData,
      signal: AbortSignal.timeout(120000),
      cache: "no-store",
    });
    const data = await readJsonResponse(response);

    if (!response.ok) {
      return NextResponse.json(
        isRecord(data) ? data : { error: `Verification service returned ${response.status}.` },
        { status: response.status },
      );
    }

    if (!isRecord(data) || typeof data.decision !== "string") {
      return NextResponse.json(
        { error: "Verification service returned an invalid decision." },
        { status: 502 },
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Clone detection proxy error:", getErrorMessage(error, "Unknown backend error."));
    return NextResponse.json(
      { error: "Voice verification service is unavailable. No verification decision was made." },
      { status: 503 },
    );
  }
}
