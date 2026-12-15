"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

export function HeaderSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const currentQ = searchParams.get("q") || "";
  const [value, setValue] = useState(currentQ);

  useEffect(() => {
    setValue(currentQ);
  }, [currentQ]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const submitSearch = (q: string) => {
    const trimmed = q.trim();
    if (trimmed) {
      router.push(`/?q=${encodeURIComponent(trimmed)}#works`);
    } else {
      router.push("/#works");
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitSearch(value);
      }}
      className="relative hidden sm:flex items-center w-52 lg:w-64"
    >
      <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="搜索作品、作者或标签…"
        aria-label="搜索作品"
        className="w-full rounded-full border border-white/12 bg-white/6 py-1.5 pl-8.5 pr-8 text-[12px] text-white placeholder:text-slate-400 outline-none transition focus:border-[#7c5cff] focus:bg-white/10"
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            setValue("");
            submitSearch("");
          }}
          aria-label="清除搜索"
          className="absolute right-2.5 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        <kbd className="pointer-events-none absolute right-2.5 hidden md:inline-flex h-4.5 w-4.5 items-center justify-center rounded border border-white/15 bg-white/5 font-mono-num text-[10px] text-slate-400">
          /
        </kbd>
      )}
    </form>
  );
}
