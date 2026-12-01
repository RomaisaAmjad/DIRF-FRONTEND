import { NextRequest } from "next/server";
import { proxyBehavioralMemory } from "../../_lib/behavioralMemory";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ subjectId: string }> },
) {
  const { subjectId } = await params;
  return proxyBehavioralMemory(request, subjectId);
}
