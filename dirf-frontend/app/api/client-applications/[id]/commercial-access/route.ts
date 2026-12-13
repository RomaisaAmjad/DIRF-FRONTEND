import { NextRequest, NextResponse } from "next/server";
import { proxyRoyaltyRequest } from "../../../_lib/royalties";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Client application ID is required." }, { status: 400 });
  }
  return proxyRoyaltyRequest(
    request,
    `/api/client-applications/${encodeURIComponent(id)}/commercial-access`,
    "PATCH",
    true,
  );
}
