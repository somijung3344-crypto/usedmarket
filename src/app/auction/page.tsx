"use client";

import Link from "next/link";
import { load, currentPrice, isEnded, fmtLeft, imgSrc } from "@/lib/auction";
import { useTick } from "@/lib/useTick";

export default function AuctionList() {
  const n = useTick();
  const items = n ? load().slice().sort((a, b) => Number(isEnded(a)) - Number(isEnded(b)) || a.endAt - b.endAt) : [];
  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">🔨 실시간 경매</h1>
          <p className="text-sm text-neutral-500">경매 전용 상품이에요. 입찰하면 최고가가 바로 갱신되고 입찰 내역은 모두 공개돼요. (데모: 일부 입찰은 시뮬레이션)</p>
        </div>
        <Link href="/auction/new" className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">경매 등록</Link>
      </div>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {items.map((a) => {
          const left = a.endAt - Date.now();
          return (
            <li key={a.id}>
              <Link href={`/auction/view/?id=${a.id}`} className="block overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-neutral-100 hover:shadow-md">
                <div className="relative aspect-square bg-neutral-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {a.image ? <img src={imgSrc(a.image)} alt={a.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-neutral-400">사진 없음</div>}
                  <span className={`absolute left-2 top-2 rounded px-2 py-0.5 text-xs font-bold text-white ${left <= 0 ? "bg-neutral-600" : left < 600_000 ? "bg-red-600" : "bg-black/70"}`}>⏱ {fmtLeft(left)}</span>
                </div>
                <div className="p-3">
                  <p className="truncate text-sm">{a.title}</p>
                  <p className="mt-1 font-bold text-brand">{currentPrice(a).toLocaleString("ko-KR")}원</p>
                  <p className="text-xs text-neutral-400">입찰 {a.bids.length}회 · {a.seller}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
