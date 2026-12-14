import { NextRequest, NextResponse } from "next/server";
import { clientEventSchema } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import { recordEvent } from "@/server/services/eventService";

export async function POST(req: NextRequest) {
  try {
    const body = clientEventSchema.parse(await req.json());
    const deviceId =
      body.deviceId ?? req.cookies.get("og_device_id")?.value ?? null;
    await recordEvent({
      name: body.name,
      deviceId,
      payload: body.payload,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "POST /api/events");
  }
}
