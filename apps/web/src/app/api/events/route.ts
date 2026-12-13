import { NextRequest, NextResponse } from "next/server";
import { recordEvent } from "@/lib/events";

const ALLOWED_CLIENT_EVENTS = new Set([
  "view_source",
  "download",
  "continue_click",
  "prompt_copy",
  "upload_start",
  "upload_done",
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "");
    if (!ALLOWED_CLIENT_EVENTS.has(name)) {
      return NextResponse.json({ error: "Unsupported event" }, { status: 400 });
    }

    const deviceId =
      typeof body.deviceId === "string"
        ? body.deviceId
        : req.cookies.get("og_device_id")?.value ?? null;

    await recordEvent({
      name,
      deviceId,
      payload:
        body.payload && typeof body.payload === "object" ? body.payload : {},
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}
