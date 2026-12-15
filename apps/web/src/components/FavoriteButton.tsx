"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";

interface FavoriteButtonProps {
  gameId: number;
  initialCount: number;
  initialFavorited: boolean;
  compact?: boolean;
}

export function FavoriteButton({
  gameId,
  initialCount,
  initialFavorited,
  compact = false,
}: FavoriteButtonProps) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/games/${gameId}/favorite`, {
        method: "POST",
      });
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/g/${gameId}`)}`);
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setFavorited(Boolean(json.favorited));
        setCount(Number(json.favoriteCount ?? count));
      }
    } finally {
      setBusy(false);
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        title={favorited ? "取消收藏" : "收藏作品"}
        className={`inline-flex items-center gap-1 rounded px-1 py-0.5 font-mono-num text-[11px] transition cursor-pointer ${
          favorited
            ? "text-[#6d4aff] font-semibold"
            : "text-[var(--muted)] hover:text-[#6d4aff]"
        }`}
      >
        <Star
          className={`h-3.5 w-3.5 ${favorited ? "fill-[#6d4aff]" : ""}`}
        />
        <span>{count}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition cursor-pointer ${
        favorited
          ? "border-[#6d4aff]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
          : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
      }`}
    >
      <Star className={`h-3.5 w-3.5 ${favorited ? "fill-[#6d4aff]" : ""}`} />
      <span>{favorited ? "已收藏" : "收藏"}</span>
      <span className="font-mono-num">{count}</span>
    </button>
  );
}
