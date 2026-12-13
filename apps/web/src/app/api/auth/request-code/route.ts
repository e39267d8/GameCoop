import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { db, authCodes } from "@opengame/db";
import { hashOtpCode, sendOtpEmail } from "@/lib/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json({ error: "请输入有效的邮箱地址" }, { status: 400 });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = hashOtpCode(email, code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    try {
      await db.insert(authCodes).values({
        email,
        codeHash,
        expiresAt,
      });
    } catch {
      return NextResponse.json(
        { error: "数据库未连接，请先启动 PostgreSQL（docker compose up -d）" },
        { status: 503 }
      );
    }

    const delivery = await sendOtpEmail(email, code);

    return NextResponse.json({
      ok: true,
      deliveredVia: delivery.deliveredVia,
      // In local dev without Resend, return code so developer can test easily
      devCode:
        process.env.NODE_ENV !== "production" && delivery.deliveredVia === "console"
          ? code
          : undefined,
    });
  } catch {
    return NextResponse.json({ error: "发送验证码失败，请稍后重试" }, { status: 500 });
  }
}
