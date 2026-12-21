import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getAlerts, POST as postAlert } from "@/app/api/alerts/route";
import { GET as getAlertStats } from "@/app/api/alerts/stats/route";
import { PATCH as patchAlertRead, PUT as putAlertRead } from "@/app/api/alerts/[alertId]/read/route";
import { POST as postAlertTrigger } from "@/app/api/alerts/trigger/route";

describe("alerts API proxy authorization", () => {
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

  it("returns 401 when user Bearer token is missing on alert reads", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const alertsRes = await getAlerts(new NextRequest("http://localhost:3000/api/alerts?userId=other-user"));
    const statsRes = await getAlertStats(new NextRequest("http://localhost:3000/api/alerts/stats?userId=other-user"));

    expect(alertsRes.status).toBe(401);
    expect(statsRes.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("returns 401 when user Bearer token is missing on mark-as-read", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const context = { params: Promise.resolve({ alertId: "alert-1" }) };

    const patchRes = await patchAlertRead(new NextRequest("http://localhost:3000/api/alerts/alert-1/read", { method: "PATCH" }), context);
    const putRes = await putAlertRead(new NextRequest("http://localhost:3000/api/alerts/alert-1/read", { method: "PUT" }), context);

    expect(patchRes.status).toBe(401);
    expect(putRes.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("forwards Bearer token and omits service credentials for user-facing alert requests", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const alertsRes = await getAlerts(
      new NextRequest("http://localhost:3000/api/alerts?userId=victim-id", {
        headers: { Authorization: "Bearer user-jwt" },
      }),
    );
    const statsRes = await getAlertStats(
      new NextRequest("http://localhost:3000/api/alerts/stats?userId=victim-id", {
        headers: { Authorization: "Bearer user-jwt" },
      }),
    );
    const readRes = await patchAlertRead(
      new NextRequest("http://localhost:3000/api/alerts/alert-1/read", {
        method: "PATCH",
        headers: { Authorization: "Bearer user-jwt" },
      }),
      { params: Promise.resolve({ alertId: "alert-1" }) },
    );

    expect(alertsRes.status).toBe(200);
    expect(statsRes.status).toBe(200);
    expect(readRes.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    for (const [url, init] of fetchSpy.mock.calls) {
      expect(String(url)).not.toContain("userId=");
      const headers = new Headers(init?.headers);
      expect(headers.get("authorization")).toBe("Bearer user-jwt");
      expect(headers.get("x-api-key")).toBeNull();
      expect(headers.get("x-api-secret")).toBeNull();
    }
  });

  it("preserves service credentials on POST trigger routes", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, triggered: true }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res1 = await postAlert(
      new NextRequest("http://localhost:3000/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "u1", decision: "DENY" }),
      }),
    );
    const res2 = await postAlertTrigger(
      new NextRequest("http://localhost:3000/api/alerts/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "u1", decision: "BORDERLINE" }),
      }),
    );

    expect(res1.status).toBe(201);
    expect(res2.status).toBe(201);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    for (const [url, init] of fetchSpy.mock.calls) {
      expect(String(url)).toContain("/api/alerts/trigger");
      const headers = new Headers(init?.headers);
      expect(headers.get("x-api-key")).toBe("test-api-key");
      expect(headers.get("x-api-secret")).toBe("test-api-secret");
    }
  });
});
