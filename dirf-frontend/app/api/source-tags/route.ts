import { NextRequest } from "next/server";
import { proxySourceTags } from "../_lib/sourceTags";

export async function POST(request: NextRequest) {
  return proxySourceTags(request, "/api/source-tags", "POST", true);
}
