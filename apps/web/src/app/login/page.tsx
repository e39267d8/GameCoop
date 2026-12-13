"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/upload";

  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "verify">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/request-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "发送失败");
      } else {
        setStep("verify");
        if (json.devCode) {
          setDevCodeHint(json.devCode);
        }
      }
    } catch {
      setError("网络异常，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, nickname }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "验证失败");
      } else {
        router.push(nextPath);
        router.refresh();
      }
    } catch {
      setError("网络异常，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold">邮箱验证码登录</h1>
        <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
          玩游戏和评价不需要登录。上传作品需要绑定邮箱，这样衍生树里的署名才能永远跟着你走。
        </p>
      </div>

      {step === "email" ? (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium">邮箱地址</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium">
              作者昵称（首次登录时生效，可选）
            </label>
            <input
              type="text"
              maxLength={32}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="例如：像素猫"
              className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[var(--accent)] py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "发送中..." : "获取 6 位验证码"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="text-xs text-[var(--muted)]">
            验证码已发送至 <strong className="text-[var(--fg)]">{email}</strong>
            <button
              type="button"
              onClick={() => setStep("email")}
              className="ml-2 text-[var(--accent)] underline cursor-pointer"
            >
              换个邮箱
            </button>
          </div>

          {devCodeHint && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              本地开发模式（未配置发信服务），验证码为：{" "}
              <strong className="font-mono text-sm">{devCodeHint}</strong>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium">6 位验证码</label>
            <input
              type="text"
              required
              pattern="\d{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="请输入 6 位数字"
              className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-base tracking-widest outline-none focus:border-[var(--accent)]"
            />
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[var(--accent)] py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "验证中..." : "登录"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--muted)]">加载中...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
