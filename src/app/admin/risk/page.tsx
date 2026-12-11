"use client";

import Link from "next/link";
import { allProducts, getSeller } from "@/lib/store";
import { riskForProduct } from "@/lib/risk";
import { useRuntime } from "@/lib/useRuntime";
import { RiskBadge } from "@/components/RiskBadge";
import { formatPrice } from "@/lib/constants";

export default function RiskAdminPage() {
  useRuntime();
  const rows = allProducts()
    .map((p) => ({ p, r: riskForProduct(p.id)! }))
    .filter((x) => x.r && x.r.level !== "낮음")
    .sort((a, b) => b.r.score - a.r.score);

  // 판매자별 이상 패턴
  const bySeller = new Map<string, number>();
  rows.forEach(({ p }) => bySeller.set(p.seller_id, (bySeller.get(p.seller_id) ?? 0) + 1));
  const total = allProducts().length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">위험 게시글 모니터링</h1>
        <p className="text-sm text-neutral-500">규칙 기반 분석으로 의심 게시글을 점수 순으로 보여 줍니다. 관리자가 확인 후 조치하는 용도이며, 자동 차단은 하지 않습니다.</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[["전체 게시글", `${total}건`], ["위험 의심", `${rows.filter((x) => x.r.level === "높음").length}건`], ["주의", `${rows.filter((x) => x.r.level === "주의").length}건`]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-neutral-100"><p className="text-xs text-neutral-500">{k}</p><p className="mt-1 text-xl font-bold">{v}</p></div>
        ))}
      </div>
      <ul className="space-y-3">
        {rows.map(({ p, r }) => {
          const s = getSeller(p.seller_id);
          return (
            <li key={p.id} className="flex gap-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-neutral-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.images[0] && <img src={p.images[0]} alt="" className="h-20 w-20 flex-none rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <RiskBadge level={r.level} />
                  <span className="text-sm font-bold">{r.score}점</span>
                  <Link href={`/product/?id=${p.id}`} className="truncate font-medium hover:underline">{p.title}</Link>
                  <span className="text-sm text-neutral-500">{formatPrice(p.price)}</span>
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  판매자 {s?.nickname} · 가입 {s?.joined_days_ago}일차 · 오늘 등록 {s?.listings_today}건 · 이 판매자의 의심 게시글 {bySeller.get(p.seller_id)}건
                  {r.marketMid ? ` · 시세 ${formatPrice(r.marketMid)}` : ""}
                </p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {r.reasons.map((x) => <li key={x.label} className="rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700">{x.label} +{x.points}</li>)}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
