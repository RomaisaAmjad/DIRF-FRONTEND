import { NextRequest, NextResponse } from "next/server";
import {
  getBackendUrl,
  getErrorMessage,
  readJsonResponse,
} from "../../_lib/backend";

const MAX_AUDIO_SIZE = 25 * 1024 * 1024;
const CONSENT_FIELDS = [
  "allowVoiceVerification",
  "allowAiTraining",
  "allowCommercialUse",
  "expiresAt",
] as const;

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in before enrolling a voice." }, { status: 401 });
  }

  let incoming: FormData;
  try {
    incoming = await request.formData();
  } catch {
    return NextResponse.json({ error: "A valid multipart form is required." }, { status: 400 });
  }

  const file = incoming.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "An audio file is required." }, { status: 400 });
  }
  if (file.size > MAX_AUDIO_SIZE) {
    return NextResponse.json({ error: "Audio file must be 25 MB or smaller." }, { status: 413 });
  }

  const outgoing = new FormData();
  outgoing.append("file", file, file.name);
  for (const field of CONSENT_FIELDS) {
    const value = incoming.get(field);
    if (typeof value === "string") outgoing.append(field, value);
  }

  try {
    const response = await fetch(getBackendUrl("/api/consent/enroll"), {
      method: "POST",
      headers: { Authorization: authorization },
      body: outgoing,
      cache: "no-store",
      signal: AbortSignal.timeout(120000),
    });
    const data = await readJsonResponse(response);
    return NextResponse.json(
      data ?? { error: "Enrollment service returned an empty response." },
      { status: response.status },
    );
  } catch (error: unknown) {
    console.error("Voice enrollment proxy error:", getErrorMessage(error, "Unknown backend error."));
    return NextResponse.json(
      { error: "Unable to connect to the voice enrollment service." },
      { status: 503 },
    );
  }
}
