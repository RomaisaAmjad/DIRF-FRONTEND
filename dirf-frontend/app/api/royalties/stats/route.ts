import { NextRequest } from "next/server";
import { proxyRoyaltyRequest } from "../../_lib/royalties";

export async function GET(request: NextRequest) {
  return proxyRoyaltyRequest(request, "/api/royalties/stats", "GET");
}
