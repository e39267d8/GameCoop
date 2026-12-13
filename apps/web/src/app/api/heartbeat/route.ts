import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { db, devices, playSessions } from "@opengame/db";
import { eq, sql } from "drizzle-orm";

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const deviceId = String(body.deviceId || "");
    const sessionId = String(body.sessionId || "");
    const versionId = Number(body.versionId);
    const deltaSeconds = Math.min(Math.max(Number(body.deltaSeconds || 0), 0), 15);
    const restartsDelta = Math.min(Math.max(Number(body.restartsDelta || 0), 0), 10);
    const deviceClass = body.deviceClass === "mobile" ? "mobile" : "desktop";
    const fromParam = body.fromParam ? String(body.fromParam).slice(0, 32) : null;

    if (!deviceId || !sessionId || !Number.isInteger(versionId)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const salt = process.env.IP_HASH_SALT || "dev-salt";
    const rawIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const ipHash = sha256(`${salt}:${rawIp}`);
    const uaHash = sha256(req.headers.get("user-agent") || "");

    try {
      await db
        .insert(devices)
        .values({
          id: deviceId,
          deviceClass,
          ipHash,
          uaHash,
        })
        .onConflictDoNothing({ target: devices.id });

      await db
        .insert(playSessions)
        .values({
          id: sessionId,
          deviceId,
          versionId,
          activeSeconds: deltaSeconds,
          restarts: restartsDelta,
          fromParam,
          lastHeartbeatAt: new Date(),
        })
        .onConflictDoUpdate({
          target: playSessions.id,
          set: {
            activeSeconds: sql`${playSessions.activeSeconds} + ${deltaSeconds}`,
            restarts: sql`${playSessions.restarts} + ${restartsDelta}`,
            lastHeartbeatAt: new Date(),
          },
        });

      const [session] = await db
        .select({ activeSeconds: playSessions.activeSeconds })
        .from(playSessions)
        .where(eq(playSessions.id, sessionId))
        .limit(1);

      const total = session?.activeSeconds ?? deltaSeconds;
      return NextResponse.json({
        ok: true,
        persisted: true,
        activeSeconds: total,
        canRate: total >= 30,
      });
    } catch {
      // Graceful fallback when Postgres is not running locally yet
      return NextResponse.json({
        ok: true,
        persisted: false,
        activeSeconds: deltaSeconds,
        canRate: false,
      });
    }
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}
