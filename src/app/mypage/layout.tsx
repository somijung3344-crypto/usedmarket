"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/mypage", label: "👤 내 정보" },
  { href: "/mypage/history", label: "🧾 거래 기록" },
  { href: "/mypage/wishlist", label: "♥ 찜 목록" },
  { href: "/mypage/listings", label: "📦 내 게시글" },
];

export default function MyLayout({ children }: { children: React.ReactNode }) {
  const path = (usePathname() || "").replace(/\/$/, "");
  return (
    <div className="space-y-5">
      <nav className="mx-auto flex max-w-3xl gap-2 overflow-x-auto text-sm">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={`whitespace-nowrap rounded-full px-4 py-2 ${path.endsWith(t.href) ? "bg-brand font-semibold text-white" : "bg-white text-neutral-600 ring-1 ring-neutral-200"}`}>{t.label}</Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
