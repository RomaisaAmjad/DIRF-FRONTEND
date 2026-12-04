import { NextRequest, NextResponse } from "next/server";
import { proxyAssetRights } from "../../../_lib/assetRights";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Subject ID is required." }, { status: 400 });
  }
  return proxyAssetRights(request, `/api/asset-rights/${encodeURIComponent(id)}/transfer`, "POST", false);
}
