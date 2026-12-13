"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface ParentInfo {
  id: number;
  title: string;
  authorNickname: string;
  licenseCode: string;
  licenseAssets: string;
}

export function UploadForm({ parent }: { parent: ParentInfo | null }) {
  const router = useRouter();

  const codeLocked = parent?.licenseCode === "GPL-3.0";
  const assetLocked = parent?.licenseAssets === "CC BY-SA 4.0";

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [licenseCode, setLicenseCode] = useState(
    codeLocked ? "GPL-3.0" : "MIT"
  );
  const [licenseAssets, setLicenseAssets] = useState(
    assetLocked ? "CC BY-SA 4.0" : "CC BY 4.0"
  );
  const [mobileState, setMobileState] = useState<
    "native" | "overlay" | "pc_only"
  >("pc_only");
  const [parentId, setParentId] = useState(parent ? String(parent.id) : "");
  const [aiTools, setAiTools] = useState("");
  const [declaration, setDeclaration] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{
    gameId: number;
    status: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("请先选择 .html 或 .zip 文件");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("title", title);
      form.append("description", description);
      form.append("licenseCode", licenseCode);
      form.append("licenseAssets", licenseAssets);
      form.append("mobileState", mobileState);
      form.append("parentId", parentId);
      form.append("aiTools", aiTools);
      form.append("declaration", declaration ? "true" : "false");

      const res = await fetch("/api/games/upload", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "上传失败");
      } else {
        setSuccess({ gameId: json.gameId, status: json.status });
        if (json.status === "live") {
          setTimeout(() => router.push(`/g/${json.gameId}`), 1200);
        }
      }
    } catch {
      setError("网络异常，请重试");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-xl font-bold text-[var(--ok)]">
          {success.status === "live"
            ? "作品已发布上线！"
            : "上传成功，已进入审核队列"}
        </h2>
        <p className="text-sm text-[var(--muted)] leading-relaxed">
          {success.status === "live"
            ? `作品编号 #${success.gameId} 已自动发布，正在跳转游戏页...`
            : `作品编号 #${success.gameId} 已通过安全扫描，审核员将在 24 小时内审核放行。`}
        </p>
        <div className="flex gap-3">
          <Link
            href={`/g/${success.gameId}`}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white"
          >
            查看作品页
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-[var(--line)] px-4 py-2 text-xs"
          >
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5"
    >
      {parent && (
        <div className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3.5 text-xs">
          正在发布衍生作品，改编自{" "}
          <strong>
            《{parent.title}》(#{parent.id})
          </strong>{" "}
          by {parent.authorNickname}。署名和衍生关系将自动保留。
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold">
          游戏文件（单个 .html 或 .zip，上限 50 MB）*
        </label>
        <input
          type="file"
          required
          accept=".html,.htm,.zip"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
        />
        <p className="text-[11px] text-[var(--muted)]">
          ZIP 根目录必须有 <code>index.html</code>。系统会自动扫描并拦截疑似
          API Key，防止泄露密钥。
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">游戏标题 *</label>
          <input
            type="text"
            required
            maxLength={60}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如：猫咪弹弹球 双人版"
            className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">
            原作编号（衍生作品填，留空会自动检测 HTML 注释）
          </label>
          <input
            type="text"
            value={parentId}
            onChange={(e) => setParentId(e.target.value.replace(/\D/g, ""))}
            disabled={Boolean(parent)}
            placeholder="例如：1（原创留空）"
            className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)] disabled:opacity-60"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold">一句话介绍</label>
        <textarea
          rows={2}
          maxLength={400}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="介绍下怎么玩，或者你在原作基础上改了什么..."
          className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">
            代码开源协议 * {codeLocked && "(已锁定继承)"}
          </label>
          <select
            value={licenseCode}
            disabled={codeLocked}
            onChange={(e) => setLicenseCode(e.target.value)}
            className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
          >
            <option value="MIT">MIT（推荐，最宽松）</option>
            <option value="Apache-2.0">Apache-2.0</option>
            <option value="GPL-3.0">GPL-3.0（强传染开源）</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">
            素材协议 * {assetLocked && "(已锁定继承)"}
          </label>
          <select
            value={licenseAssets}
            disabled={assetLocked}
            onChange={(e) => setLicenseAssets(e.target.value)}
            className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
          >
            <option value="CC BY 4.0">CC BY 4.0（需署名）</option>
            <option value="CC BY-SA 4.0">CC BY-SA 4.0（相同方式共享）</option>
            <option value="CC0-1.0">CC0-1.0（公共领域）</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold">手机支持情况 *</label>
          <select
            value={mobileState}
            onChange={(e) =>
              setMobileState(e.target.value as "native" | "overlay" | "pc_only")
            }
            className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
          >
            <option value="native">手机可玩（自带触屏操作）</option>
            <option value="overlay">虚拟键位可玩（需方向键+空格）</option>
            <option value="pc_only">仅电脑</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold">
          使用的 AI 工具（可选，逗号分隔）
        </label>
        <input
          type="text"
          value={aiTools}
          onChange={(e) => setAiTools(e.target.value)}
          placeholder="例如：GPT, Claude, DeepSeek, Cursor"
          className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      <label className="flex items-start gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-3 text-xs cursor-pointer">
        <input
          type="checkbox"
          required
          checked={declaration}
          onChange={(e) => setDeclaration(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          我确认这些代码和素材是我自己创作的，或我有权按所选开源协议公开，且允许社区玩家查看源码、下载并基于此作品“接着做”。
        </span>
      </label>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-[var(--accent)] py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
      >
        {submitting ? "正在扫描并上传..." : "提交发布"}
      </button>
    </form>
  );
}
