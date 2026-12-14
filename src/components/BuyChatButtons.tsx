"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getProduct } from "@/lib/store";
import { toggleWish, useWish } from "@/lib/wish";

export function BuyChatButtons({ id, disabled }: { id: string; disabled?: boolean }) {
  const router = useRouter();
  const { user, list } = useWish();
  const liked = list.some((w) => w.id === id);

  function wish() {
    if (!user) return router.push("/login");
    const p = getProduct(id);
    if (p) toggleWish({ id, title: p.title, price: p.price });
  }

  return (
    <div className="flex gap-2">
      <button onClick={wish} aria-label="찜하기" title={user ? "찜하기" : "로그인 후 찜할 수 있어요"} className={`w-14 rounded-xl border text-xl ${liked ? "border-red-300 bg-red-50 text-red-500" : "border-neutral-300 bg-white text-neutral-400"}`}>{liked ? "♥" : "♡"}</button>
      <Link href={`/chat/?id=${id}`} className="flex-1 rounded-xl border border-brand py-3 text-center font-semibold text-brand">문의하기</Link>
      {disabled
        ? <span className="flex-1 rounded-xl bg-neutral-300 py-3 text-center font-semibold text-white">판매완료</span>
        : <Link href={`/checkout/?id=${id}`} className="flex-1 rounded-xl bg-brand py-3 text-center font-semibold text-white">구매하기</Link>}
    </div>
  );
}
