"use client";

import { Suspense } from "react";
import Link from "next/link";
import { getSeller, getSellerActivity } from "@/lib/store";
import { CONDITIONS, formatPrice } from "@/lib/constants";
import { TRUST_UNKNOWN, sellerTrustUnknown } from "@/lib/risk";
import { useRuntime } from "@/lib/useRuntime";
import { useQuery } from "@/lib/useQuery";
import { StatusStamp } from "@/components/StatusStamp";

export default function SellerPage() {
  return <Suspense fallback={null}><Seller /></Suspense>;
}

function Seller() {
  useRuntime();
  const { id } = useQuery();
  const seller = id ? getSeller(id) : null;
  if (!id || !seller) return <p className="py-20 text-center text-neutral-500">판매자를 찾을 수 없어요. <Link href="/" className="text-brand underline">홈으로</Link></p>;
  const { active, sold } = getSellerActivity(id);
  const total = sold.reduce((s, x) => s + x.price, 0);

  const stat = (label: string, value: string) => (
    <div className="rounded-xl bg-neutral-100 p-3 text-center"><p className="text-xs text-neutral-500">{label}</p><p className="mt-0.5 font-bold">{value}</p></div>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">{seller.nickname}</h1>
          <p className="text-sm text-neutral-500">가입 {seller.joined_days_ago}일차{sellerTrustUnknown(id) ? ` · ${TRUST_UNKNOWN}` : seller.trust > 0 ? ` · 매너 ${seller.trust.toFixed(1)}` : ""}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stat("판매 완료", `${sold.length}건`)}
          {stat("판매 중", `${active.length}건`)}
          {stat("오늘 등록", `${seller.listings_today}건`)}
          {stat("누적 판매 금액", sold.length ? formatPrice(total) : "-")}
        </div>
        {seller.joined_days_ago <= 7 && seller.listings_today >= 5 && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">가입한 지 얼마 안 됐는데 오늘 올린 글이 많아요. 거래 전에 한 번 더 확인해 보세요.</p>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-bold">이전 판매 내역 ({sold.length})</h2>
        {sold.length === 0 ? (
          <p className="rounded-2xl bg-white py-10 text-center text-sm text-neutral-400">아직 판매 완료된 거래가 없어요.</p>
        ) : (
          <ul className="divide-y overflow-hidden rounded-2xl bg-white shadow-sm">
            {sold.map((h) => {
              const row = (
                <div className="flex items-center gap-3 p-3">
                  {h.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={h.image} alt="" className="h-12 w-12 flex-none rounded-lg object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{h.title}</p>
                    <p className="text-xs text-neutral-400">{h.sold_at} · {h.category} · {CONDITIONS[h.condition]}</p>
                  </div>
                  <p className="flex-none text-sm font-bold">{formatPrice(h.price)}</p>
                </div>
              );
              return <li key={h.id}>{h.product_id ? <Link href={`/product/?id=${h.product_id}`} className="block hover:bg-neutral-50">{row}</Link> : row}</li>;
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-bold">판매 중인 상품 ({active.length})</h2>
        {active.length === 0 ? (
          <p className="rounded-2xl bg-white py-10 text-center text-sm text-neutral-400">지금 판매 중인 상품이 없어요.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {active.map((p) => (
              <li key={p.id}>
                <Link href={`/product/?id=${p.id}`} className="block overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-neutral-100">
                  <div className="relative aspect-square bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.images[0] && <img src={p.images[0]} alt={p.title} className="h-full w-full object-cover" />}
                    <StatusStamp status={p.status} />
                  </div>
                  <div className="p-2"><p className="truncate text-sm">{p.title}</p><p className="text-sm font-bold">{formatPrice(p.price)}</p></div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
