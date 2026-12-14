"use client";

import { useMemo, useState } from "react";
import { APP_URL } from "@/lib/config";

interface ContinueModalProps {
  gameId: number;
  title: string;
  authorNickname: string;
  licenseCode: string;
  distributionMode?: "web_hosted" | "downloadable";
  isSingleSmallFile: boolean;
  totalBytes: number;
  fileCount: number;
  inlineCode: string | null;
  buttonClassName?: string;
}

const PRESET_PROMPTS: Array<{ label: string; text: string }> = [
  {
    label: "换主题",
    text: "把整体美术风格换成可爱的猫咪主题，调整配色和音效氛围，保持原有核心玩法流畅。",
  },
  {
    label: "加关卡",
    text: "在现有玩法基础上增加 3 个有不同机制的新关卡，并增加关卡选择界面。",
  },
  {
    label: "做成手机版",
    text: "优化手机竖屏自适应布局，并加上顺手的触屏操作或虚拟按键，确保在手机浏览器里可以直接玩。",
  },
  {
    label: "调难度",
    text: "增加“轻松 / 正常 / 地狱”三种难度模式，让新手更容易上手，高手也有挑战感。",
  },
  {
    label: "修 bug",
    text: "检查并修复游戏中的碰撞判定、边界溢出或界面错位问题，并提升整体手感。",
  },
];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ContinueModal({
  gameId,
  title,
  authorNickname,
  licenseCode,
  distributionMode = "web_hosted",
  isSingleSmallFile,
  totalBytes,
  fileCount,
  inlineCode,
  buttonClassName,
}: ContinueModalProps) {
  const [open, setOpen] = useState(false);
  const [requirement, setRequirement] = useState("");
  const [copied, setCopied] = useState(false);

  const shortUrl = `${APP_URL.replace(/^https?:\/\//, "")}/${gameId}`;

  const promptText = useMemo(() => {
    const reqText =
      requirement.trim() ||
      "【在这里写你想怎么改，比如：把主角换成一只猫，再加一个双人模式】";
    const codeSection =
      isSingleSmallFile && inlineCode
        ? inlineCode
        : "代码在我附带的压缩包里";

    if (distributionMode === "downloadable") {
      return `下面是 GameCoop 上的开源作品《${title}》的源码工程。
作者：${authorNickname}　协议：${licenseCode}　原址：${shortUrl}

请在这份工程的基础上，按我的要求修改，并遵守下面几条：
1. 给出每个改动过的完整文件，并说明你改了哪些地方以及如何在本地运行。
2. 不要硬编码任何 API Key 或私人密钥。
3. 在 README.md 或主源码文件开头保留这行署名注释，并在下一行写上你这次改了什么：
   <!-- gamecoop:parent=${gameId} 基于《${title}》by ${authorNickname}，${licenseCode} -->

我的要求：
${reqText}

代码：
${codeSection}`;
    }

    return `下面是 GameCoop 上的开源游戏《${title}》的完整代码。
作者：${authorNickname}　协议：${licenseCode}　原址：${shortUrl}

请在这份代码的基础上，按我的要求修改，并遵守下面几条：
1. 输出完整代码，不要只给片段。单文件就输出一个可以直接用浏览器打开的 HTML 文件；多文件就给出每个改动过的完整文件。
2. 不要加入需要 API Key、登录或后端服务器的功能，游戏要能在浏览器里独立运行。
3. 保留文件开头的这行注释，并在下一行补上你这次改了什么：
   <!-- gamecoop:parent=${gameId} 基于《${title}》by ${authorNickname}，${licenseCode} -->
4. 如果改动后适合手机，请顺便加上触屏操作。

我的要求：
${reqText}

代码：
${codeSection}`;
  }, [
    authorNickname,
    distributionMode,
    gameId,
    inlineCode,
    isSingleSmallFile,
    licenseCode,
    requirement,
    shortUrl,
    title,
  ]);

  const logClientEvent = (name: string) => {
    try {
      const deviceId = localStorage.getItem("og_device_id");
      void fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          deviceId,
          payload: { gameId, isSingleSmallFile },
        }),
      });
    } catch {}
  };

  const handleOpen = () => {
    setOpen(true);
    setCopied(false);
    logClientEvent("continue_click");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      logClientEvent("prompt_copy");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={
          buttonClassName ||
          "rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 transition cursor-pointer"
        }
      >
        接着做
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold">接着做《{title}》</h2>
                <p className="text-xs text-[var(--muted)]">
                  {isSingleSmallFile
                    ? `单文件小作品（${formatSize(totalBytes)}），提示词已自动附带完整代码`
                    : `共 ${fileCount} 个文件（${formatSize(totalBytes)}），请配合下载代码压缩包一起发给 AI`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2.5 py-1 text-sm text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--fg)] cursor-pointer"
              >
                关闭
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto p-5 text-sm">
              {/* Step 1 */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">
                    第 1 步：写下你想怎么改，复制提示词
                  </h3>
                  {!isSingleSmallFile && (
                    <a
                      href={`/api/games/${gameId}/download?format=zip`}
                      className="rounded-md border border-[var(--accent)] px-2.5 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    >
                      下载代码压缩包
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PRESET_PROMPTS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setRequirement(preset.text)}
                      className="rounded-full border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                <textarea
                  value={requirement}
                  onChange={(e) => setRequirement(e.target.value)}
                  rows={2}
                  placeholder="在这里写你想怎么改，比如：把主角换成一只猫，再加一个双人模式（也可以点上面的快捷按钮）"
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                />

                <div className="relative">
                  <pre className="max-h-48 overflow-auto rounded-lg border border-[var(--line)] bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700 whitespace-pre-wrap break-all">
                    {promptText}
                  </pre>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                  >
                    {copied ? "✓ 已复制完整提示词" : "一键复制提示词"}
                  </button>
                  <a
                    href={`/api/games/${gameId}/download`}
                    className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs text-[var(--fg)] hover:bg-[var(--bg)]"
                  >
                    单独下载源码文件
                  </a>
                </div>
              </div>

              {/* Step 2 */}
              <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-3.5 text-xs text-[var(--muted)] leading-relaxed">
                <strong className="text-[var(--fg)]">
                  第 2 步：贴到你自己用的 AI 工具里
                </strong>
                <p className="mt-1">
                  豆包、Kimi、DeepSeek、ChatGPT、Claude、Cursor 等都可以。提示词里的署名注释会自动帮平台识别原作，请不要删除它。平台不提供 AI，也不收任何费用。
                </p>
              </div>

              {/* Step 3 */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--accent-soft)]/50 p-3.5">
                <div className="text-xs">
                  <strong className="text-[var(--fg)]">
                    第 3 步：改好后发布衍生作品
                  </strong>
                  <p className="mt-0.5 text-[var(--muted)]">
                    上传页会自动关联原作《{title}》，署名永远跟着作品走。
                  </p>
                </div>
                <a
                  href={`/upload?parent=${gameId}`}
                  className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                >
                  去发布衍生作品 →
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
