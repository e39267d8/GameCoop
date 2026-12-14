import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import hljs from "highlight.js";
import {
  getGameById,
  getInlineSourceInfo,
  getVersionFiles,
  readVersionTextFile,
} from "@/server/services/gameService";
import { recordEvent } from "@/server/services/eventService";
import { ContinueModal } from "@/components/ContinueModal";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getLangForFile(filename: string): string | undefined {
  const ext = filename.split(".").pop()?.toLowerCase();
  const map: Record<string, string> = {
    html: "xml",
    htm: "xml",
    svg: "xml",
    xml: "xml",
    js: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    jsx: "javascript",
    ts: "typescript",
    tsx: "typescript",
    css: "css",
    json: "json",
    md: "markdown",
    py: "python",
    cs: "csharp",
    cpp: "cpp",
    c: "c",
    rs: "rust",
    go: "go",
    lua: "lua",
    sh: "bash",
    yml: "yaml",
    yaml: "yaml",
  };
  return ext ? map[ext] : undefined;
}

export default async function SourcePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ file?: string }>;
}) {
  const { id } = await params;
  const { file } = await searchParams;
  const gameId = Number(id);
  if (!Number.isInteger(gameId) || gameId <= 0) {
    notFound();
  }

  const game = await getGameById(gameId);
  if (!game) {
    notFound();
  }

  void recordEvent({
    name: "view_source",
    payload: {
      gameId: game.id,
      version: game.versionLabel,
      file: file || "index.html",
    },
  });

  const [files, inlineInfo] = await Promise.all([
    getVersionFiles(game.id, game.versionLabel),
    getInlineSourceInfo(game.id, game.versionLabel),
  ]);
  const selectedPath =
    file && files.some((f) => f.relPath === file)
      ? file
      : files[0]?.relPath || "index.html";

  const fileData =
    files.length > 0
      ? await readVersionTextFile(game.id, game.versionLabel, selectedPath)
      : null;

  let highlightedHtml = "";
  if (fileData && !fileData.isBinary) {
    const lang = getLangForFile(selectedPath);
    try {
      highlightedHtml = lang
        ? hljs.highlight(fileData.content, { language: lang }).value
        : hljs.highlightAuto(fileData.content).value;
    } catch {
      highlightedHtml = fileData.content
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div className="space-y-1">
          <Link
            href={`/g/${game.id}`}
            className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--fg)] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>返回《{game.title}》</span>
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-[var(--fg)]">
            {game.title} · 源码
          </h1>
          <div className="font-mono-num text-xs text-[var(--muted)]">
            {game.versionLabel} · {game.licenseCode} · {files.length} 个文件 ·{" "}
            {formatBytes(inlineInfo.totalBytes)}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/games/${game.id}/download`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-2)] transition"
          >
            <Download className="h-3.5 w-3.5 text-[var(--muted)]" />
            <span>下载</span>
          </a>
          <ContinueModal
            gameId={game.id}
            title={game.title}
            authorNickname={game.authorNickname}
            licenseCode={game.licenseCode}
            distributionMode={game.distributionMode}
            isSingleSmallFile={inlineInfo.isSingleSmallFile}
            totalBytes={inlineInfo.totalBytes}
            fileCount={inlineInfo.fileCount}
            inlineCode={inlineInfo.inlineCode}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3 self-start">
          <div className="mb-2 flex items-center justify-between px-2 text-xs font-semibold text-[var(--muted)]">
            <span>文件</span>
            <span className="font-mono-num">{files.length}</span>
          </div>
          <ul className="space-y-0.5 text-xs">
            {files.map((entry) => {
              const active = entry.relPath === selectedPath;
              return (
                <li key={entry.relPath}>
                  <Link
                    href={`/g/${game.id}/source?file=${encodeURIComponent(entry.relPath)}`}
                    className={`flex items-center justify-between gap-2 rounded px-2 py-1.5 font-mono-num transition ${
                      active
                        ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                        : "text-[var(--fg)] hover:bg-[var(--bg)]"
                    }`}
                  >
                    <span className="truncate">{entry.relPath}</span>
                    <span className="shrink-0 text-[11px] text-[var(--muted)]">
                      {formatBytes(entry.sizeBytes)}
                    </span>
                  </Link>
                </li>
              );
            })}
            {files.length === 0 && (
              <li className="px-2 py-4 text-center text-[var(--muted)]">
                暂无源码文件
              </li>
            )}
          </ul>
        </aside>

        <section className="min-w-0 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--surface)]">
          <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--bg)] px-4 py-2.5 text-xs">
            <span className="font-mono-num font-medium text-[var(--fg)]">
              {selectedPath}
            </span>
            <span className="font-mono-num text-[var(--muted)]">
              {game.licenseCode}
            </span>
          </div>

          {!fileData ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">
              无法读取该文件。
            </div>
          ) : fileData.isBinary ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">
              二进制文件不支持文本预览，请下载完整工程包查看。
            </div>
          ) : (
            <div className="overflow-x-auto">
              {fileData.truncated && (
                <div className="border-b border-[var(--warn)]/30 bg-[var(--warn-soft)] px-4 py-2 text-xs text-[var(--warn)]">
                  文件较大，仅展示前 512 KB，完整内容请下载源码。
                </div>
              )}
              <pre className="p-4 font-mono-num text-xs leading-relaxed">
                <code dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
