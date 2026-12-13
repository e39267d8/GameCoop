"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminGameActions({
  gameId,
  status,
  isFeatured,
}: {
  gameId: number;
  status: string;
  isFeatured: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const patch = async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/games/${gameId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {status !== "live" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ status: "live" })}
          className="rounded bg-[var(--ok)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          审核通过
        </button>
      )}
      {status !== "hidden" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ status: "hidden" })}
          className="rounded border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
        >
          下架隐藏
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => patch({ isFeatured: !isFeatured })}
        className="rounded border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--fg)] hover:border-[var(--accent)] disabled:opacity-50 cursor-pointer"
      >
        {isFeatured ? "取消精选" : "设为本周精选"}
      </button>
    </div>
  );
}
