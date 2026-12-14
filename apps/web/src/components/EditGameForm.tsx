"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, Save } from "lucide-react";
import { TARGET_PLATFORMS } from "@opengame/shared";
import type { EditableGame } from "@/server/services/gameEditService";
import { Hint, Label, Section } from "./FormBits";

export function EditGameForm({ game }: { game: EditableGame }) {
  const router = useRouter();
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(game.title);
  const [description, setDescription] = useState(game.description);
  const [repoUrl, setRepoUrl] = useState(game.repoUrl || "");
  const [aiTools, setAiTools] = useState(game.aiTools.join(", "));
  const [platforms, setPlatforms] = useState<string[]>(game.platforms);
  const [runInstructions, setRunInstructions] = useState(game.runInstructions);
  const [mobileState, setMobileState] = useState(game.mobileState);
  const [changeSummary, setChangeSummary] = useState(game.changeSummary);

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(game.cover);
  const [removeCover, setRemoveCover] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isDownloadable = game.distributionMode === "downloadable";

  const togglePlatform = (p: string) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const form = new FormData();
      form.append("title", title);
      form.append("description", description);
      form.append("repoUrl", repoUrl);
      form.append("aiTools", aiTools);
      form.append("platforms", platforms.join(","));
      form.append("runInstructions", runInstructions);
      form.append("mobileState", mobileState);
      form.append("changeSummary", changeSummary);
      if (coverFile) {
        form.append("cover", coverFile);
      }
      if (removeCover) {
        form.append("removeCover", "true");
      }

      const res = await fetch(`/api/games/${game.id}`, {
        method: "PATCH",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "保存失败");
        return;
      }
      router.push(`/g/${game.id}`);
      router.refresh();
    } catch {
      setError("网络异常，请重试");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Section index="01" title="基本信息">
        <div>
          <Label>标题</Label>
          <input
            type="text"
            required
            maxLength={60}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <Label>一句话介绍</Label>
          <textarea
            rows={2}
            maxLength={400}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="会显示在作品卡片上"
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] leading-relaxed outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <Label>封面图</Label>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="flex h-[72px] w-32 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-[var(--line-strong)] bg-[var(--bg)] text-[var(--muted)] transition hover:border-[var(--accent)]/60 cursor-pointer"
            >
              {coverPreview && !removeCover ? (
                <img
                  src={coverPreview}
                  alt="封面预览"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
            </button>
            <div>
              <input
                ref={coverInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.gif"
                onChange={(e) => {
                  const selected = e.target.files?.[0] || null;
                  setCoverFile(selected);
                  if (selected) {
                    setCoverPreview(URL.createObjectURL(selected));
                    setRemoveCover(false);
                  }
                }}
                className="hidden"
              />
              <p className="text-[12px] leading-relaxed text-[var(--muted)]">
                16:9 横图，PNG / JPG / WebP，上限 5 MB。
              </p>
              {coverPreview && !removeCover && (
                <button
                  type="button"
                  onClick={() => {
                    setCoverFile(null);
                    setRemoveCover(true);
                  }}
                  className="mt-1 text-[12px] text-[var(--muted)] underline underline-offset-2 hover:text-[var(--fg)] cursor-pointer"
                >
                  移除封面
                </button>
              )}
            </div>
          </div>
        </div>
      </Section>

      <Section index="02" title="来源与署名">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>开源仓库</Label>
            <input
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <Label>用到的 AI 工具</Label>
            <input
              type="text"
              value={aiTools}
              onChange={(e) => setAiTools(e.target.value)}
              placeholder="例如：Claude, Cursor, 即梦"
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        {game.parentId && (
          <div>
            <Label>这次改了什么</Label>
            <input
              type="text"
              maxLength={200}
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              placeholder="会显示在衍生树节点上"
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
            />
          </div>
        )}

        <Hint>
          原作关系、文件内容和协议不在这里改。要从别的作品分叉，去那个作品的页面点「接着做」。
        </Hint>
      </Section>

      <Section index="03" title="运行">
        {isDownloadable ? (
          <>
            <div>
              <Label>运行环境</Label>
              <div className="flex flex-wrap gap-1.5">
                {TARGET_PLATFORMS.map((p) => {
                  const active = platforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`rounded-md border px-2.5 py-1 text-[12px] transition cursor-pointer ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--line)] text-[var(--fg)] hover:border-[var(--accent)]"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <Label>本地运行</Label>
              <textarea
                rows={3}
                maxLength={2000}
                value={runInstructions}
                onChange={(e) => setRunInstructions(e.target.value)}
                className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono-num text-[12px] leading-relaxed outline-none focus:border-[var(--accent)]"
              />
            </div>
          </>
        ) : (
          <div className="sm:max-w-xs">
            <Label>手机支持</Label>
            <select
              value={mobileState}
              onChange={(e) =>
                setMobileState(
                  e.target.value as "native" | "overlay" | "pc_only"
                )
              }
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[13px]"
            >
              <option value="native">手机可玩</option>
              <option value="overlay">需虚拟键位</option>
              <option value="pc_only">仅电脑</option>
            </select>
          </div>
        )}
      </Section>

      <div className="space-y-3 border-t border-[var(--line)] pt-7">
        {error && (
          <div className="rounded-md border border-red-200 bg-[var(--danger-soft)] p-3 text-[12px] text-[var(--danger)]">
            {error}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "保存中…" : "保存修改"}
          </button>
          <button
            type="button"
            onClick={() => router.push(`/g/${game.id}`)}
            className="text-[13px] text-[var(--muted)] transition hover:text-[var(--fg)] cursor-pointer"
          >
            取消
          </button>
        </div>
      </div>
    </form>
  );
}
