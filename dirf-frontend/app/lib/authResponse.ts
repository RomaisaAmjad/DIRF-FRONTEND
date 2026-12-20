function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export type UserRole = "identity_subject" | "staff" | "admin";

function isUserRole(value: unknown): value is UserRole {
  return value === "identity_subject" || value === "staff" || value === "admin";
}

export function getAuthCredentials(value: unknown) {
  if (!isRecord(value) || typeof value.token !== "string" || !value.token || !isRecord(value.user)) {
    throw new Error("Authentication service returned an invalid response.");
  }

  const rawUserId = value.user.id;
  if (typeof rawUserId !== "string" && typeof rawUserId !== "number") {
    throw new Error("Authentication response did not include a valid user ID.");
  }
  if (!isUserRole(value.user.role)) {
    throw new Error("Authentication response did not include a valid user role.");
  }
  const rawSubjectId = value.user.subjectId;

  return {
    token: value.token,
    role: value.user.role,
    subjectId: typeof rawSubjectId === "string" && rawSubjectId ? rawSubjectId : "",
    fullName: typeof value.user.fullName === "string" ? value.user.fullName : null,
  };
}

export function isDemoAuthResponse(value: unknown) {
  return isRecord(value) && value.source === "demo";
}

export function getAuthErrorMessage(value: unknown, fallback: string) {
  if (!isRecord(value)) return fallback;
  if (typeof value.error === "string") return value.error;
  if (typeof value.message === "string") return value.message;
  return fallback;
}
