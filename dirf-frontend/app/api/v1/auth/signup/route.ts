import { NextRequest } from "next/server";
import { handleAuthRequest } from "../../../_lib/auth";

export async function POST(request: NextRequest) {
  return handleAuthRequest(request, "signup");
}
