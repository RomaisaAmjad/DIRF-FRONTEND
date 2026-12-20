import { NextRequest } from "next/server";
import { proxyRoyaltyRequest } from "../_lib/royalties";

export async function GET(request: NextRequest) {
  const query = new URLSearchParams();
  for (const key of ["status", "page", "limit"]) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) query.set(key, value);
  }
  const suffix = query.size ? `?${query.toString()}` : "";
  return proxyRoyaltyRequest(request, `/api/royalties${suffix}`, "GET");
}
