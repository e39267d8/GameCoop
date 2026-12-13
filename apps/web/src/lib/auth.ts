import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db, users } from "@opengame/db";
import { eq } from "drizzle-orm";

export const SESSION_COOKIE_NAME = "gc_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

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
  const list = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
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
  } catch {
    return null;
  }
}

export async function sendOtpEmail(email: string, code: string): Promise<{
  deliveredVia: "resend" | "console";
}> {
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
      throw new Error(`Resend API error: ${txt}`);
    }
    return { deliveredVia: "resend" };
  }

  console.log(`\n========================================`);
  console.log(`[GameCoop Auth] 邮箱验证码 (${email}): ${code}`);
  console.log(`========================================\n`);
  return { deliveredVia: "console" };
}
