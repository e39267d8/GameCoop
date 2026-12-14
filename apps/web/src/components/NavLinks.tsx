"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "探索作品" },
  { href: "/upload", label: "发布作品" },
  { href: "/about", label: "社区公约" },
];

export function NavLinks({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  if (mobile) {
    return (
      <nav className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-[var(--line)] px-4 py-1.5 text-xs">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-md px-2.5 py-1 font-medium transition ${
                active
                  ? "bg-[var(--surface-2)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="hidden md:flex items-center gap-1 text-[13px] font-medium">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-md px-2.5 py-1.5 transition ${
              active
                ? "bg-[var(--surface-2)] text-[var(--fg)] font-semibold"
                : "text-[var(--muted)] hover:bg-[var(--surface-2)]/70 hover:text-[var(--fg)]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
