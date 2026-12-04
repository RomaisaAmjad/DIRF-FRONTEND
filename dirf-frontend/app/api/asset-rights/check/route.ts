import { NextRequest } from "next/server";
import { proxyAssetRights } from "../../_lib/assetRights";

export async function POST(request: NextRequest) {
  return proxyAssetRights(request, "/api/asset-rights/check", "POST", true);
}
