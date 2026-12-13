import { NextRequest, NextResponse } from "next/server";
import { proxyRoyaltyRequest } from "../../../_lib/royalties";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Royalty ID is required." }, { status: 400 });
  }
  return proxyRoyaltyRequest(
    request,
    `/api/royalties/${encodeURIComponent(id)}/settle`,
    "PATCH",
    true,
  );
}
