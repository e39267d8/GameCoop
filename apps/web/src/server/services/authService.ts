import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db, authCodes, users } from "@opengame/db";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { AppError } from "@opengame/shared";

export const SESSION_COOKIE_NAME = "gc_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface SessionUser {
  id: number;
  email: string;
  nickname: string;
  role: "user" | "reviewer" | "admin";
}

function getSecret(): string {
  return process.env.SESSION_SECRET || "dev-session-secret-not-for-production";
}

export function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${email.toLowerCase()}:${code}`)
    .digest("hex");
}

export function createSessionToken(userId: number): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `${userId}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userIdStr, expStr, sig] = parts;
  const userId = Number(userIdStr);
  const exp = Number(expStr);
  if (!Number.isInteger(userId) || !Number.isInteger(exp)) return null;
  if (exp < Math.floor(Date.now() / 1000)) return null;

  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(`${userIdStr}.${expStr}`)
    .digest("hex");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  return userId;
}

export function isAdminEmail(email: string): boolean {
  const raw = process.env.ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.trim().toLowerCase());
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  if (
    process.env.PREVIEW_DEMO_MODE === "true" &&
    process.env.NODE_ENV !== "production"
  ) {
    return null;
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const userId = verifySessionToken(token);
  if (!userId) return null;

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      nickname: users.nickname,
      role: users.role,
      status: users.status,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || user.status !== "active") return null;
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    role: user.role,
  };
}

async function deliverOtpEmail(
  email: string,
  code: string
): Promise<"resend" | "console"> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "GameCoop <noreply@gamecoop.org>";

  if (apiKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: `【GameCoop】你的登录验证码：${code}`,
        text: `你好，你的 GameCoop 登录验证码是：${code}（10 分钟内有效）。如非本人操作请忽略。`,
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Resend API error (${res.status}): ${txt}`);
    }
    return "resend";
  }

  console.log(`\n========================================`);
  console.log(`[GameCoop Auth] 邮箱验证码 (${email}): ${code}`);
  console.log(`========================================\n`);
  return "console";
}

export async function requestOtpCode(email: string): Promise<{
  deliveredVia: "resend" | "console";
  devCode?: string;
}> {
  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = hashOtpCode(email, code);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db.insert(authCodes).values({
    email,
    codeHash,
    expiresAt,
  });

  const deliveredVia = await deliverOtpEmail(email, code);
  return {
    deliveredVia,
    devCode:
      process.env.NODE_ENV !== "production" && deliveredVia === "console"
        ? code
        : undefined,
  };
}

export async function verifyOtpCode(params: {
  email: string;
  code: string;
  nickname: string;
}): Promise<{ user: SessionUser; token: string }> {
  const codeHash = hashOtpCode(params.email, params.code);
  const now = new Date();

  const user = await db.transaction(async (tx) => {
    const [record] = await tx
      .select()
      .from(authCodes)
      .where(
        and(
          eq(authCodes.email, params.email),
          eq(authCodes.codeHash, codeHash),
          isNull(authCodes.consumedAt),
          gt(authCodes.expiresAt, now)
        )
      )
      .orderBy(desc(authCodes.createdAt))
      .limit(1);

    if (!record) {
      throw AppError.unauthorized("验证码无效或已过期，请重新获取");
    }

    await tx
      .update(authCodes)
      .set({ consumedAt: now })
      .where(eq(authCodes.id, record.id));

    let [existing] = await tx
      .select()
      .from(users)
      .where(eq(users.email, params.email))
      .limit(1);

    const shouldBeAdmin = isAdminEmail(params.email);

    if (!existing) {
      const defaultNickname =
        params.nickname || params.email.split("@")[0].slice(0, 20) || "开发者";
      [existing] = await tx
        .insert(users)
        .values({
          email: params.email,
          nickname: defaultNickname,
          role: shouldBeAdmin ? "admin" : "user",
          status: "active",
        })
        .returning();
    } else if (shouldBeAdmin && existing.role !== "admin") {
      [existing] = await tx
        .update(users)
        .set({ role: "admin" })
        .where(eq(users.id, existing.id))
        .returning();
    }

    if (existing.status !== "active") {
      throw AppError.forbidden("该账号已被停用");
    }

    return {
      id: existing.id,
      email: existing.email,
      nickname: existing.nickname,
      role: existing.role,
    } satisfies SessionUser;
  });

  return {
    user,
    token: createSessionToken(user.id),
  };
}
