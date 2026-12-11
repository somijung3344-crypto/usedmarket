"use client";
import Link from "next/link";

export function BuyChatButtons({ id, disabled }: { id: string; disabled?: boolean }) {
  return (
    <div className="flex gap-2">
      <Link href={`/chat/?id=${id}`} className="flex-1 rounded-xl border border-brand py-3 text-center font-semibold text-brand">문의하기</Link>
      {disabled
        ? <span className="flex-1 rounded-xl bg-neutral-300 py-3 text-center font-semibold text-white">구매 불가</span>
        : <Link href={`/checkout/?id=${id}`} className="flex-1 rounded-xl bg-brand py-3 text-center font-semibold text-white">구매하기</Link>}
    </div>
  );
}
