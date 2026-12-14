"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { APP_URL } from "@/lib/config";

export function CopyLinkButton({ gameId }: { gameId: number }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const shortUrl = `${APP_URL.replace(/\/$/, "")}/${gameId}`;
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)] transition cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="text-[var(--accent)]">已复制</span>
        </>
      ) : (
        <>
          <Link2 className="h-3.5 w-3.5 text-[var(--muted)]" />
          <span>复制链接</span>
        </>
      )}
    </button>
  );
}
