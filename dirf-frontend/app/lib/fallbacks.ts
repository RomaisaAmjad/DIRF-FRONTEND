export function isDemoAuthEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.AEGIS_DEMO_AUTH_ENABLED === "true" &&
    Boolean(process.env.AEGIS_DEMO_AUTH_SECRET)
  );
}

export function isLocalConsentFallbackEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.AEGIS_LOCAL_CONSENT_FALLBACK === "true";
}

export function isLocalAuditFallbackEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.AEGIS_LOCAL_AUDIT_FALLBACK === "true";
}

export function isLocalConsentFallbackSource(source: unknown) {
  return source === "local" || source === "aegis_gateway_fallback";
}
