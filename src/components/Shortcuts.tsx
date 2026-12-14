"use client";
import Link from "next/link";
import { useUser } from "@/lib/auth";

const ITEMS = [
  { href: "/products/new", icon: "📝", label: "판매하기", sub: "AI 적정가 추천" },
  { href: "/auction", icon: "🔨", label: "실시간 경매", sub: "입찰·낙찰" },
  { href: "/search", icon: "📷", label: "사진으로 찾기", sub: "비슷한 상품" },
  { href: "/market", icon: "📈", label: "시세 분석", sub: "가격 그래프" },
  { href: "/admin/risk", icon: "🛡️", label: "위험 모니터링", sub: "사기 의심 글" },
  { href: "/mypage", icon: "👤", label: "마이페이지", sub: "거래·계좌·지역", auth: true },
  { href: "/mypage/listings", icon: "📦", label: "내 게시글", sub: "수정·삭제·모아보기", auth: true },
];

export function Shortcuts() {
  const { user } = useUser();
  const items = ITEMS.filter((i) => !("auth" in i) || user);
  return (
    <nav aria-label="바로가기" className="grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-8">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className="flex flex-col items-center rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-neutral-100 transition hover:-translate-y-0.5 hover:shadow-md">
          <span className="text-2xl">{i.icon}</span>
          <span className="mt-1 text-sm font-semibold">{i.label}</span>
          <span className="text-[11px] text-neutral-400">{i.sub}</span>
        </Link>
      ))}
    </nav>
  );
}
