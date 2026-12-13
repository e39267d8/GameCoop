import { NextResponse } from "next/server";
import { db } from "@opengame/db";
import { sql } from "drizzle-orm";

export async function GET() {
  let dbOk = false;
  try {
    await db.execute(sql`select 1`);
    dbOk = true;
  } catch {
    dbOk = false;
  }

  return NextResponse.json({
    ok: true,
    db: dbOk ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
}
