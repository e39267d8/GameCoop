"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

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
    <div className="mx-auto max-w-md rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5">
      <div className="space-y-1.5 border-b border-[var(--line)] pb-4">
        <h1 className="text-[22px] font-bold leading-tight tracking-tight text-[var(--fg)]">
          用邮箱登录
        </h1>
        <p className="text-[13px] leading-[1.8] text-[var(--muted)]">
          玩和评价不需要登录。发布作品才需要邮箱，这样衍生树里才能对上你的署名。
        </p>
      </div>

      {step === "email" ? (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[var(--fg)]">
              邮箱地址
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[var(--fg)]">
              昵称（选填）
            </label>
            <input
              type="text"
              maxLength={32}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="首次登录时作为你的作者署名"
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[var(--accent)] py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? "发送中…" : "发送验证码"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="text-xs text-[var(--muted)]">
            验证码已发往 <strong className="text-[var(--fg)]">{email}</strong>
            <button
              type="button"
              onClick={() => setStep("email")}
              className="ml-2 text-[var(--accent)] hover:underline cursor-pointer"
            >
              更换邮箱
            </button>
          </div>

          {devCodeHint && (
            <div className="rounded-md border border-[var(--warn)]/30 bg-[var(--warn-soft)] p-3 text-xs text-[var(--warn)]">
              本地开发验证码：<strong className="font-mono-num">{devCodeHint}</strong>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-[var(--fg)]">
              验证码
            </label>
            <input
              type="text"
              required
              pattern="\d{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="6 位数字"
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono-num text-base tracking-widest outline-none focus:border-[var(--accent)]"
            />
          </div>

          {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[var(--accent)] py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? "验证中…" : "登录"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-[var(--muted)]">
          加载中…
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
