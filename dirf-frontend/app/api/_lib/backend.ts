export function getBackendUrl(path: string) {
  const baseUrl = process.env.DIRF_BACKEND_URL || "http://localhost:5001";
  return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export function getBackendHeaders(json = false) {
  const headers: Record<string, string> = {};

  if (json) headers["Content-Type"] = "application/json";
  if (process.env.DIRF_API_KEY) headers["x-api-key"] = process.env.DIRF_API_KEY;
  if (process.env.DIRF_API_SECRET) headers["x-api-secret"] = process.env.DIRF_API_SECRET;

  return headers;
}

export async function readJsonResponse(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
