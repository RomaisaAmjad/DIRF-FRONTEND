import { NextRequest } from "next/server";
import { proxySourceTags } from "../../../_lib/sourceTags";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxySourceTags(
    request,
    `/api/source-tags/${encodeURIComponent(id)}/redact`,
    "PATCH",
    true,
  );
}
