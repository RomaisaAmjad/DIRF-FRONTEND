import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.DIRF_BACKEND_URL ||
  "http://127.0.0.1:5000";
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
    return NextResponse.json({ error: "Sign in before enrolling a voice" }, { status: 401 });
  }

  try {
    const incoming = await request.formData();
    const file = incoming.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "An audio file is required" }, { status: 400 });
    }
    if (file.size > MAX_AUDIO_SIZE) {
      return NextResponse.json({ error: "Audio file must be 25 MB or smaller" }, { status: 413 });
    }

    const outgoing = new FormData();
    outgoing.append("file", file, file.name);
    for (const field of CONSENT_FIELDS) {
      const value = incoming.get(field);
      if (typeof value === "string") outgoing.append(field, value);
    }

    const response = await fetch(`${BACKEND_URL}/api/consent/enroll`, {
      method: "POST",
      headers: { authorization },
      body: outgoing,
      cache: "no-store",
      signal: AbortSignal.timeout(120000),
    });
    const data = await response.json().catch(() => ({ error: "Invalid response from enrollment service" }));
    if (!response.ok && !data.error && data.message) data.error = data.message;
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "Unable to connect to the voice enrollment service" },
      { status: 503 }
    );
  }
}
