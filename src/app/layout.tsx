import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "usedmarket | AI 중고거래",
  description: "AI가 적정가를 알려 주고 사기 위험을 미리 알려 주는 중고거래",
};

const NAV = [
  { href: "/market", label: "시세 분석" },
  { href: "/search", label: "사진으로 찾기" },
  { href: "/auction", label: "경매" },
  { href: "/admin/risk", label: "위험 모니터링" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
            <Link href="/" className="text-xl font-extrabold text-brand">usedmarket</Link>
            <nav className="hidden flex-1 gap-5 text-sm text-neutral-600 sm:flex">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-neutral-900">{n.label}</Link>)}
            </nav>
            <div className="ml-auto flex items-center gap-3 text-sm">
              <span className="hidden rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-500 md:inline">데모 모드 · 로그인은 추후 연결</span>
              <Link href="/products/new" className="rounded-full bg-brand px-4 py-2 font-semibold text-white">판매하기</Link>
            </div>
          </div>
          <nav className="flex gap-4 overflow-x-auto border-t px-4 py-2 text-sm text-neutral-600 sm:hidden">
            {NAV.map((n) => <Link key={n.href} href={n.href} className="whitespace-nowrap">{n.label}</Link>)}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-10 text-xs text-neutral-400">
          AI 추천가와 위험 알림은 참고용이며 거래의 안전을 보장하지 않습니다. 직접 확인 후 거래하세요.
        </footer>
      </body>
    </html>
  );
}
