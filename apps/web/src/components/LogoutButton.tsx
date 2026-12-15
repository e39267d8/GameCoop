"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  };
  return (
    <button
      type="button"
      onClick={handleLogout}
      className="text-xs text-slate-300 hover:text-white transition cursor-pointer"
    >
      退出
    </button>
  );
}
