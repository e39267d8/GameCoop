import { NextRequest, NextResponse } from "next/server";
import { db, authCodes, users } from "@opengame/db";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import {
  createSessionToken,
  hashOtpCode,
  isAdminEmail,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.code || "").trim();
    const nicknameInput = String(body.nickname || "").trim().slice(0, 32);

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "请输入邮箱和 6 位数字验证码" },
        { status: 400 }
      );
    }

    const codeHash = hashOtpCode(email, code);
    const now = new Date();

    const [record] = await db
      .select()
      .from(authCodes)
      .where(
        and(
          eq(authCodes.email, email),
          eq(authCodes.codeHash, codeHash),
          isNull(authCodes.consumedAt),
          gt(authCodes.expiresAt, now)
        )
      )
      .orderBy(desc(authCodes.createdAt))
      .limit(1);

    if (!record) {
      return NextResponse.json(
        { error: "验证码无效或已过期，请重新获取" },
        { status: 401 }
      );
    }

    await db
      .update(authCodes)
      .set({ consumedAt: now })
      .where(eq(authCodes.id, record.id));

    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    const shouldBeAdmin = isAdminEmail(email);

    if (!user) {
      const defaultNickname =
        nicknameInput || email.split("@")[0].slice(0, 20) || "开发者";
      [user] = await db
        .insert(users)
        .values({
          email,
          nickname: defaultNickname,
          role: shouldBeAdmin ? "admin" : "user",
          status: "active",
        })
        .returning();
    } else if (shouldBeAdmin && user.role !== "admin") {
      [user] = await db
        .update(users)
        .set({ role: "admin" })
        .where(eq(users.id, user.id))
        .returning();
    }

    const token = createSessionToken(user.id);
    const res = NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        role: user.role,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return res;
  } catch {
    return NextResponse.json({ error: "登录验证失败" }, { status: 500 });
  }
}
