import { NextRequest } from "next/server";
import { proxyAssetRights } from "../../_lib/assetRights";

export async function GET(request: NextRequest) {
  return proxyAssetRights(request, "/api/asset-rights/me", "GET", false);
}
