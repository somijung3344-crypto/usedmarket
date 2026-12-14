"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { load, currentPrice, minBid, isEnded, placeBid, fmtLeft, imgSrc } from "@/lib/auction";
import { useTick } from "@/lib/useTick";
import { useQuery } from "@/lib/useQuery";
import { Icon } from "@/components/Icon";

export default function AuctionViewPage() {
  return <Suspense fallback={null}><View /></Suspense>;
}

function View() {
  const n = useTick();
  const { id } = useQuery();
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  if (!n) return null;
  const a = load().find((x) => x.id === id);
  if (!a) return <p className="py-20 text-center text-neutral-500">경매를 찾을 수 없어요. <Link href="/auction" className="text-brand underline">목록으로</Link></p>;
  const ended = isEnded(a);
  const left = a.endAt - Date.now();
  const cur = currentPrice(a);
  const winner = a.bids[a.bids.length - 1];
  const mine = a.seller === "나";

  function bid(v: number) {
    const e = placeBid(a!.id, "나", v);
    setMsg(e ? { ok: false, t: e } : { ok: true, t: `${v.toLocaleString("ko-KR")}원으로 입찰했어요!` });
    setAmount("");
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {a.image ? <img src={imgSrc(a.image)} alt={a.title} className="w-full rounded-xl bg-white object-cover" /> : <div className="flex aspect-square items-center justify-center rounded-xl bg-neutral-200 text-neutral-500">사진 없음</div>}
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-neutral-500">경매 · 판매자 {a.seller}</p>
          <h1 className="text-2xl font-bold">{a.title}</h1>
          <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-700">{a.desc || "설명이 없습니다."}</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-brand-soft p-3"><p className="text-xs text-neutral-500">{a.bids.length ? "현재 최고가" : "시작가"}</p><p className="font-extrabold text-brand">{cur.toLocaleString("ko-KR")}원</p></div>
            <div className="rounded-xl bg-neutral-100 p-3"><p className="text-xs text-neutral-500">남은 시간</p><p className={`font-bold ${!ended && left < 600_000 ? "text-red-600" : ""}`}>{fmtLeft(left)}</p></div>
            <div className="rounded-xl bg-neutral-100 p-3"><p className="text-xs text-neutral-500">입찰 횟수</p><p className="font-bold">{a.bids.length}회</p></div>
          </div>
          {ended ? (
            <p className="rounded-xl bg-neutral-100 p-4 text-center font-semibold">{winner ? `${winner.user}님이 ${winner.amount.toLocaleString("ko-KR")}원에 낙찰` : "입찰 없이 종료됐어요."}</p>
          ) : mine ? (
            <p className="rounded-xl bg-neutral-100 p-4 text-center text-sm text-neutral-600">내가 등록한 경매예요. 입찰은 다른 사용자만 할 수 있어요.</p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); bid(Number(amount)); }} className="space-y-2">
              <div className="flex gap-2">
                <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`${minBid(a).toLocaleString("ko-KR")}원 이상`} className="flex-1 rounded-lg border border-neutral-300 px-3 py-2.5 outline-none focus:border-brand" />
                <button className="rounded-lg bg-brand px-5 font-semibold text-white">입찰하기</button>
              </div>
              <button type="button" onClick={() => bid(minBid(a))} className="w-full rounded-lg bg-brand-soft py-2 text-sm font-semibold text-brand">최소 금액({minBid(a).toLocaleString("ko-KR")}원)으로 바로 입찰</button>
              <p className="text-xs text-neutral-400">종료 1분 전에 입찰하면 1분 연장돼요. 데모라 실제 결제는 없어요.</p>
            </form>
          )}
          {msg && <p className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.t}</p>}
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-2 font-bold">입찰 내역 (공개)</h2>
          {a.bids.length === 0 ? <p className="text-sm text-neutral-400">아직 입찰이 없어요. 첫 입찰자가 되어 보세요!</p> : (
            <ul className="max-h-64 divide-y overflow-y-auto text-sm">
              {a.bids.slice().reverse().map((b, i) => (
                <li key={b.at + b.user + i} className="flex justify-between py-2">
                  <span>{i === 0 && <Icon name="crown" className="mr-1 inline-block h-3.5 w-3.5 align-[-2px] text-amber-500" />}{b.user}</span>
                  <span className="font-medium">{b.amount.toLocaleString("ko-KR")}원 <span className="ml-2 text-xs text-neutral-400">{new Date(b.at).toTimeString().slice(0, 8)}</span></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
