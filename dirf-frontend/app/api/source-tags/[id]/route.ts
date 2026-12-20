import { NextRequest } from "next/server";
import { proxySourceTags } from "../../_lib/sourceTags";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxySourceTags(
    request,
    `/api/source-tags/${encodeURIComponent(id)}`,
    "GET",
    false,
  );
}
