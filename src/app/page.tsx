"use client";

import { Suspense } from "react";
import Link from "next/link";
import { allProducts, getSeller } from "@/lib/store";
import { CATEGORIES, formatPrice } from "@/lib/constants";
import { riskForProduct } from "@/lib/risk";
import { useRuntime } from "@/lib/useRuntime";
import { useQuery } from "@/lib/useQuery";
import { RiskBadge } from "@/components/RiskBadge";
import { Shortcuts } from "@/components/Shortcuts";
import { StatusStamp } from "@/components/StatusStamp";
import { Icon } from "@/components/Icon";

export default function HomePage() {
  return <Suspense fallback={null}><Home /></Suspense>;
}

function Home() {
  useRuntime();
  const searchParams = useQuery();
  let items = allProducts();
  if (searchParams.q) items = items.filter((p) => p.title.toLowerCase().includes(searchParams.q!.toLowerCase()));
  if (searchParams.category) items = items.filter((p) => p.category === searchParams.category);
  if (searchParams.sort === "price_asc") items.sort((a, b) => a.price - b.price);
  else if (searchParams.sort === "price_desc") items.sort((a, b) => b.price - a.price);

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-sm ${active ? "bg-brand text-white" : "bg-white text-neutral-600 ring-1 ring-neutral-200"}`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-brand to-orange-400 p-6 text-white sm:p-8">
        <h1 className="text-2xl font-extrabold sm:text-3xl">AI와 통계를 활용한 중고거래</h1>
        <p className="mt-2 text-sm text-orange-50">적정가 추천 · 사진으로 비슷한 상품 찾기 · 사기 위험 알림 · 시세 그래프</p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link href="/search" className="rounded-full bg-white px-4 py-2 font-semibold text-brand"><Icon name="camera" className="mr-1.5 inline-block h-4 w-4 align-[-3px]" />사진으로 찾기</Link>
          <Link href="/market" className="rounded-full bg-white/20 px-4 py-2 font-semibold"><Icon name="trend" className="mr-1.5 inline-block h-4 w-4 align-[-3px]" />시세 분석</Link>
        </div>
      </section>

      <Shortcuts />

      <form className="flex flex-col gap-2 sm:flex-row">
        <input name="q" defaultValue={searchParams.q ?? ""} placeholder="찾고 싶은 물건을 검색해 보세요"
          className="flex-1 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 outline-none focus:border-brand" />
        {searchParams.category && <input type="hidden" name="category" value={searchParams.category} />}
        <select name="sort" defaultValue={searchParams.sort ?? "latest"} className="rounded-lg border border-neutral-300 bg-white px-3 py-2.5">
          <option value="latest">최신순</option>
          <option value="price_asc">낮은 가격순</option>
          <option value="price_desc">높은 가격순</option>
        </select>
        <button className="rounded-lg bg-neutral-900 px-5 py-2.5 font-medium text-white">검색</button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Link href="/" className={chip(!searchParams.category)}>전체</Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={`/?category=${encodeURIComponent(c)}`} className={chip(searchParams.category === c)}>{c}</Link>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="py-20 text-center text-neutral-500">조건에 맞는 상품이 없어요.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => {
            const risk = riskForProduct(p.id);
            return (
              <li key={p.id}>
                <Link href={`/product/?id=${p.id}`} className="block overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-neutral-100 transition hover:shadow-md">
                  <div className="relative aspect-square bg-neutral-100">
                    {p.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0]} alt={p.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-neutral-400">사진 없음</div>
                    )}
                    <StatusStamp status={p.status} />
                    {risk && risk.level !== "낮음" && <span className="absolute right-2 top-2"><RiskBadge level={risk.level} /></span>}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm">{p.title}</p>
                    <p className="mt-1 font-bold">{formatPrice(p.price)}</p>
                    <p className="mt-1 truncate text-xs text-neutral-400">{p.region} · {getSeller(p.seller_id)?.nickname}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
