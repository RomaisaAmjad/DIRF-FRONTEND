import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getBehavioralMemory } from "@/app/api/behavioral-memory/route";
import { GET as getBehavioralMemoryBySubject } from "@/app/api/behavioral-memory/[subjectId]/route";

const SUBJECT_ID = "33333333-3333-4333-8333-333333333333";

describe("behavioral memory API proxy authorization", () => {
  const originalKey = process.env.DIRF_API_KEY;
  const originalSecret = process.env.DIRF_API_SECRET;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.DIRF_API_KEY = "test-api-key";
    process.env.DIRF_API_SECRET = "test-api-secret";
  });

  afterEach(() => {
    if (originalKey === undefined) delete process.env.DIRF_API_KEY;
    else process.env.DIRF_API_KEY = originalKey;
    if (originalSecret === undefined) delete process.env.DIRF_API_SECRET;
    else process.env.DIRF_API_SECRET = originalSecret;
  });

  it("returns 401 when Authorization Bearer token is missing", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res1 = await getBehavioralMemory(
      new NextRequest(`http://localhost:3000/api/behavioral-memory?subjectId=${SUBJECT_ID}`),
    );
    const res2 = await getBehavioralMemoryBySubject(
      new NextRequest(`http://localhost:3000/api/behavioral-memory/${SUBJECT_ID}`),
      { params: Promise.resolve({ subjectId: SUBJECT_ID }) },
    );

    expect(res1.status).toBe(401);
    expect(res2.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("forwards Bearer token and omits x-api-key and x-api-secret", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ subjectId: SUBJECT_ID, entries: [], total: 0 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res1 = await getBehavioralMemory(
      new NextRequest(`http://localhost:3000/api/behavioral-memory?subjectId=${SUBJECT_ID}&driftLevel=high&page=2&pageSize=10`, {
        headers: { Authorization: "Bearer user-jwt" },
      }),
    );
    const res2 = await getBehavioralMemoryBySubject(
      new NextRequest(`http://localhost:3000/api/behavioral-memory/${SUBJECT_ID}`, {
        headers: { Authorization: "Bearer user-jwt" },
      }),
      { params: Promise.resolve({ subjectId: SUBJECT_ID }) },
    );

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    const [url1, init1] = fetchSpy.mock.calls[0];
    expect(String(url1)).toContain(`/api/behavioral-memory/${SUBJECT_ID}/drift-history?page=2&pageSize=10&driftLevel=high`);
    const headers1 = new Headers(init1?.headers);
    expect(headers1.get("authorization")).toBe("Bearer user-jwt");
    expect(headers1.get("x-api-key")).toBeNull();
    expect(headers1.get("x-api-secret")).toBeNull();
  });

  it("preserves backend 403 error status and payload", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "You can only access behavioral memory for your own subject" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await getBehavioralMemory(
      new NextRequest(`http://localhost:3000/api/behavioral-memory?subjectId=${SUBJECT_ID}`, {
        headers: { Authorization: "Bearer user-jwt" },
      }),
    );

    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "You can only access behavioral memory for your own subject" });
  });
});
