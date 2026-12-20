import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import Providers from "@/app/providers";
import { PermissionCard } from "@/app/components/PermissionCard";
import { GET, PATCH, POST } from "@/app/api/consent/route";

describe("Consent Grant & Revoke Workflow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders PermissionCard with guardrail and toggles permission", () => {
    const onChange = vi.fn();
    render(
      <Providers>
        <PermissionCard permission="voiceVerification" checked={false} onChange={onChange} />
      </Providers>,
    );

    expect(screen.getByText("Voice verification")).toBeInTheDocument();
    expect(screen.getByText("Never allows sharing your voiceprint with third parties.")).toBeInTheDocument();

    const toggle = screen.getByRole("switch", { name: /voice verification: not allowed/i });
    fireEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("hides guardrail in compact PermissionCard mode", () => {
    render(
      <Providers>
        <PermissionCard permission="aiTraining" checked={true} onChange={vi.fn()} compact />
      </Providers>,
    );

    expect(screen.getByText("AI training")).toBeInTheDocument();
    expect(screen.queryByText("Never allows training without a fresh consent check.")).not.toBeInTheDocument();
  });

  it("rejects GET /api/consent without Bearer token", async () => {
    const req = new NextRequest("http://localhost:3000/api/consent");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("validates subjectId on POST /api/consent and forwards grant to backend", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/consent", {
      method: "POST",
      body: JSON.stringify({ allowVoiceVerification: true }),
    });
    const badRes = await POST(badReq);
    expect(badRes.status).toBe(400);

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({ id: "con-1", status: "granted", allowVoiceVerification: true }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const okReq = new NextRequest("http://localhost:3000/api/consent", {
      method: "POST",
      headers: { Authorization: "Bearer tok-1" },
      body: JSON.stringify({
        subjectId: "sub-1",
        allowVoiceVerification: true,
        allowAiTraining: false,
        allowCommercialUse: false,
      }),
    });
    const okRes = await POST(okReq);
    const okJson = await okRes.json();

    expect(okRes.status).toBe(200);
    expect(okJson.success).toBe(true);
    expect(okJson.source).toBe("backend");
    expect(okJson.record.status).toBe("granted");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("forwards PATCH /api/consent revoke action to backend revoke endpoint", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({ id: "con-1", status: "revoked" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const req = new NextRequest("http://localhost:3000/api/consent", {
      method: "PATCH",
      headers: { Authorization: "Bearer tok-1" },
      body: JSON.stringify({ consentId: "con-1", action: "revoke" }),
    });
    const res = await PATCH(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.record.status).toBe("revoked");
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain("/api/consent/con-1/revoke");
  });
});
