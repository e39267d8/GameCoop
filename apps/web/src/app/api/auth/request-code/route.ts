import { NextRequest, NextResponse } from "next/server";
import { requestCodeSchema } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import { requestOtpCode } from "@/server/services/authService";

export async function POST(req: NextRequest) {
  try {
    const body = requestCodeSchema.parse(await req.json());
    const result = await requestOtpCode(body.email);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err, "POST /api/auth/request-code");
  }
}
