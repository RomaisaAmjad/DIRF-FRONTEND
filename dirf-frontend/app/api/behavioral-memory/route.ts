import { NextRequest } from "next/server";
import { proxyBehavioralMemory } from "../_lib/behavioralMemory";

export async function GET(request: NextRequest) {
  return proxyBehavioralMemory(request);
}
