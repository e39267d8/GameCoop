import { NextRequest, NextResponse } from "next/server";
import { verifyCodeSchema } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifyOtpCode,
} from "@/server/services/authService";

export async function POST(req: NextRequest) {
  try {
    const body = verifyCodeSchema.parse(await req.json());
    const { user, token } = await verifyOtpCode(body);

    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return res;
  } catch (err) {
    return handleApiError(err, "POST /api/auth/verify");
  }
}
