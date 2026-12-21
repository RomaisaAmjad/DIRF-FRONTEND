import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import FallbackNotice from "@/app/components/FallbackNotice";
import Providers from "@/app/providers";
import { handleAuthRequest } from "@/app/api/_lib/auth";
import { POST as postConsent } from "@/app/api/consent/route";
import { proxyAuditEndpoint } from "@/app/api/_lib/auditProxy";
import { GET as verifyAudit } from "@/app/api/audit-log/verify/route";
import { getAuthCredentials, isDemoAuthResponse } from "@/app/lib/authResponse";
import { useAppStore } from "@/app/store/useAppStore";
import {
  isDemoAuthEnabled,
  isLocalAuditFallbackEnabled,
  isLocalConsentFallbackEnabled,
  isLocalConsentFallbackSource,
} from "@/app/lib/fallbacks";

const envKeys = [
  "AEGIS_DEMO_AUTH_ENABLED",
  "AEGIS_DEMO_AUTH_SECRET",
  "AEGIS_LOCAL_CONSENT_FALLBACK",
  "AEGIS_CONSENT_SIGNING_SECRET",
  "AEGIS_LOCAL_AUDIT_FALLBACK",
] as const;

const originalEnv = new Map<string, string | undefined>();

function authRequest() {
  return new NextRequest("http://localhost:3000/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "demo@example.test", password: "example-password" }),
  });
}

function consentRequest(withAuth = true) {
  return new NextRequest("http://localhost:3000/api/consent", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(withAuth ? { Authorization: "Bearer test-token" } : {}),
    },
    body: JSON.stringify({
      subjectId: "test-subject",
      email: "demo@example.test",
      fullName: "Demo User",
      allowVoiceVerification: true,
    }),
  });
}

function auditRequest(withAuth = true) {
  return new NextRequest("http://localhost:3000/api/audit-log", {
    headers: withAuth ? { Authorization: "Bearer test-token" } : undefined,
  });
}

describe("fallback safeguards", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAppStore.getState().logout();
    for (const key of envKeys) {
      originalEnv.set(key, process.env[key]);
      delete process.env[key];
    }
    vi.stubEnv("NODE_ENV", "test");
  });

  afterEach(() => {
    for (const key of envKeys) {
      const value = originalEnv.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    originalEnv.clear();
    vi.unstubAllEnvs();
  });

  it("keeps all fallback paths off by default and rejects their flags in production", () => {
    process.env.AEGIS_DEMO_AUTH_SECRET = "test-demo-secret";
    process.env.AEGIS_CONSENT_SIGNING_SECRET = "test-consent-secret";
    expect(isDemoAuthEnabled()).toBe(false);
    expect(isLocalConsentFallbackEnabled()).toBe(false);
    expect(isLocalAuditFallbackEnabled()).toBe(false);

    process.env.AEGIS_DEMO_AUTH_ENABLED = "true";
    process.env.AEGIS_LOCAL_CONSENT_FALLBACK = "true";
    process.env.AEGIS_LOCAL_AUDIT_FALLBACK = "true";
    vi.stubEnv("NODE_ENV", "production");

    expect(isDemoAuthEnabled()).toBe(false);
    expect(isLocalConsentFallbackEnabled()).toBe(false);
    expect(isLocalAuditFallbackEnabled()).toBe(false);
  });

  it("does not return demo credentials when disabled or in production", async () => {
    process.env.AEGIS_DEMO_AUTH_SECRET = "test-demo-secret";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));

    const disabledResponse = await handleAuthRequest(authRequest(), "login");
    expect(disabledResponse.status).toBe(503);

    vi.stubEnv("NODE_ENV", "production");
    process.env.AEGIS_DEMO_AUTH_ENABLED = "true";
    const productionResponse = await handleAuthRequest(authRequest(), "login");
    expect(productionResponse.status).toBe(503);
    expect(await productionResponse.json()).not.toHaveProperty("token");
  });

  it("labels demo credentials when the development fallback is explicitly enabled", async () => {
    process.env.AEGIS_DEMO_AUTH_ENABLED = "true";
    process.env.AEGIS_DEMO_AUTH_SECRET = "test-demo-secret";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));

    const response = await handleAuthRequest(authRequest(), "login");
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.source).toBe("demo");
    const credentials = getAuthCredentials(data);
    expect(credentials.role).toBe("identity_subject");
    useAppStore.getState().login(
      "Demo User",
      "demo@example.test",
      credentials.token,
      credentials.subjectId,
      true,
      credentials.role,
      isDemoAuthResponse(data) ? "demo" : "backend",
    );
    expect(useAppStore.getState().authMode).toBe("demo");
    expect(localStorage.getItem("authMode")).toBe("demo");

    render(
      <Providers>
        <FallbackNotice kind="demo-auth" source={useAppStore.getState().authMode} />
      </Providers>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Demo authentication");
    useAppStore.getState().logout();
  });

  it("requires user Bearer authorization for consent and audit proxies", async () => {
    const consentResponse = await postConsent(consentRequest(false));
    expect(consentResponse.status).toBe(401);

    const auditResponse = await proxyAuditEndpoint(
      auditRequest(false),
      "/api/audit-log",
      () => ({ logs: [] }),
      "Audit",
    );
    expect(auditResponse.status).toBe(401);

    const verifyResponse = await verifyAudit(auditRequest(false));
    expect(verifyResponse.status).toBe(401);
  });

  it("does not create local consent data when disabled or in production", async () => {
    process.env.AEGIS_CONSENT_SIGNING_SECRET = "test-consent-secret";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));

    const disabledResponse = await postConsent(consentRequest());
    expect(disabledResponse.status).toBe(503);

    vi.stubEnv("NODE_ENV", "production");
    process.env.AEGIS_LOCAL_CONSENT_FALLBACK = "true";
    const productionResponse = await postConsent(consentRequest());
    expect(productionResponse.status).toBe(503);
    expect(await productionResponse.json()).not.toHaveProperty("record");
  });

  it("labels consent records returned by the enabled local fallback", async () => {
    process.env.AEGIS_LOCAL_CONSENT_FALLBACK = "true";
    process.env.AEGIS_CONSENT_SIGNING_SECRET = "test-consent-secret";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));

    const response = await postConsent(consentRequest());
    const data = await response.json();
    expect(response.status).toBe(200);

    render(
      <Providers>
        <FallbackNotice
          kind="consent"
          source={isLocalConsentFallbackSource(data.source) ? "local" : "backend"}
        />
      </Providers>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Local consent fallback");
  });

  it("does not serve the process-local audit ledger when disabled or in production", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    const buildFallback = vi.fn(() => ({ logs: [] }));

    const disabledResponse = await proxyAuditEndpoint(
      auditRequest(),
      "/api/audit-log",
      buildFallback,
      "Audit",
    );
    expect(disabledResponse.status).toBe(503);

    vi.stubEnv("NODE_ENV", "production");
    process.env.AEGIS_LOCAL_AUDIT_FALLBACK = "true";
    const productionResponse = await proxyAuditEndpoint(
      auditRequest(),
      "/api/audit-log",
      buildFallback,
      "Audit",
    );
    expect(productionResponse.status).toBe(503);
    expect(buildFallback).not.toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    vi.stubEnv("NODE_ENV", "test");
    delete process.env.AEGIS_LOCAL_AUDIT_FALLBACK;
    const disabledVerification = await verifyAudit(auditRequest());
    expect(disabledVerification.status).toBe(503);

    vi.stubEnv("NODE_ENV", "production");
    process.env.AEGIS_LOCAL_AUDIT_FALLBACK = "true";
    const productionVerification = await verifyAudit(auditRequest());
    expect(productionVerification.status).toBe(503);
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it("labels records returned from an enabled local audit fallback", async () => {
    process.env.AEGIS_LOCAL_AUDIT_FALLBACK = "true";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));

    const response = await proxyAuditEndpoint(
      auditRequest(),
      "/api/audit-log",
      () => ({ logs: [] }),
      "Audit",
    );
    const data = await response.json();

    render(
      <Providers>
        <FallbackNotice kind="audit" source={data.source} />
      </Providers>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Not real audit evidence");
  });

  it("shows a clear warning only for demo or process-local fallback data", () => {
    const { rerender } = render(
      <Providers>
        <FallbackNotice kind="audit" source="local" />
      </Providers>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Not real audit evidence");
    expect(screen.getByRole("alert")).toHaveTextContent("not treat them as durable");

    rerender(
      <Providers>
        <FallbackNotice
          kind="consent"
          source={isLocalConsentFallbackSource("aegis_gateway_fallback") ? "local" : "backend"}
        />
      </Providers>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Local consent fallback");

    rerender(
      <Providers>
        <FallbackNotice kind="demo-auth" source="demo" />
      </Providers>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Demo authentication");

    rerender(
      <Providers>
        <FallbackNotice kind="audit" source="backend" />
      </Providers>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
