import { NextRequest, NextResponse } from "next/server";
import { heartbeatSchema } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import { recordHeartbeat } from "@/server/services/ratingService";

export async function POST(req: NextRequest) {
  try {
    const body = heartbeatSchema.parse(await req.json());
    const rawIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "";

    const result = await recordHeartbeat({
      ...body,
      rawIp,
      userAgent,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err, "POST /api/heartbeat");
  }
}
