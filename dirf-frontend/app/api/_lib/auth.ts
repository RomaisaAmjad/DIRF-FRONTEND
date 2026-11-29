import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getBackendUrl, getErrorMessage, isRecord, readJsonResponse } from "./backend";

function demoAuthResponse(email: string, name?: string) {
  const secret = process.env.AEGIS_DEMO_AUTH_SECRET;
  if (process.env.NODE_ENV === "production" || process.env.AEGIS_DEMO_AUTH_ENABLED !== "true" || !secret) {
    return NextResponse.json(
      { error: "Authentication service is unavailable. Please try again later." },
      { status: 503 },
    );
  }

  const userId = crypto.randomUUID();
  const tokenHeader = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const tokenPayload = Buffer.from(
    JSON.stringify({
      sub: userId,
      email,
      role: "user",
      ...(name ? { name } : {}),
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
    }),
  ).toString("base64url");
  const tokenSignature = crypto
    .createHmac("sha256", secret)
    .update(`${tokenHeader}.${tokenPayload}`)
    .digest("base64url");

  return NextResponse.json({
    success: true,
    token: `${tokenHeader}.${tokenPayload}.${tokenSignature}`,
    user: { id: userId, subjectId: userId, email, ...(name ? { name } : {}) },
  });
}

export async function handleAuthRequest(request: NextRequest, action: "login" | "signup") {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON body is required." }, { status: 400 });
  }

  if (!isRecord(body) || typeof body.email !== "string" || !body.email.trim() ||
      typeof body.password !== "string" || !body.password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const email = body.email.trim();
  const nameValue = typeof body.fullName === "string" ? body.fullName : body.name;
  const name = typeof nameValue === "string" ? nameValue.trim() : undefined;

  try {
    const response = await fetch(getBackendUrl(`/api/v1/auth/${action}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: body.password, ...(name ? { fullName: name } : {}) }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    const data = await readJsonResponse(response);

    if (!response.ok) {
      return NextResponse.json(
        isRecord(data) ? data : { error: `Authentication was rejected (${response.status}).` },
        { status: response.status },
      );
    }

    return NextResponse.json(data ?? { error: "Authentication service returned an empty response." }, {
      status: response.status,
    });
  } catch (error: unknown) {
    console.error(`${action} backend request failed:`, getErrorMessage(error, "Unknown backend error."));
    return demoAuthResponse(email, name);
  }
}
