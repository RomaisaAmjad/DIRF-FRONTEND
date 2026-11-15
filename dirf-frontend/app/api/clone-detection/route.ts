import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Audio file is required" },
        { status: 400 }
      );
    }

    const backendFormData = new FormData();
    backendFormData.append("file", file);

    const response = await fetch(
      `${process.env.DIRF_BACKEND_URL}/api/clone-detection/verify`,
      {
        method: "POST",
        headers: {
          "x-api-key": process.env.DIRF_API_KEY || "",
          "x-api-secret": process.env.DIRF_API_SECRET || "",
        },
        body: backendFormData,
      }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Clone detection proxy error:", error);

    return NextResponse.json(
      { error: "Unable to connect to DIRF backend" },
      { status: 500 }
    );
  }
}