"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useWish, toggleWish } from "@/lib/wish";
import { getProduct } from "@/lib/store";
import { formatPrice, STATUS_LABEL } from "@/lib/constants";
import { useUser } from "@/lib/auth";
import { useRuntime } from "@/lib/useRuntime";

export default function Wishlist() {
  const { ready, user: u } = useUser();
  const { list } = useWish();
  const router = useRouter();
  useRuntime();
  useEffect(() => { if (ready && !u) router.replace("/login"); }, [ready, u, router]);
  if (!ready || !u) return <p className="py-20 text-center text-neutral-500">로그인이 필요한 페이지예요...</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-bold">♥ 찜 목록 ({list.length})</h1>
      {list.length === 0 ? <p className="rounded-2xl bg-white py-16 text-center text-sm text-neutral-400">찜한 상품이 없어요. 상품 상세에서 ♡ 를 눌러 보세요.</p> : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {list.map((w) => {
            const p = getProduct(w.id);
            return (
              <li key={w.id} className="relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-neutral-100">
                <Link href={`/product/?id=${w.id}`} className="block">
                  <div className="relative aspect-square bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p?.images[0] && <img src={p.images[0]} alt={w.title} className="h-full w-full object-cover" />}
                    {p?.status === "sold" && <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">{STATUS_LABEL.sold}</span>}
                  </div>
                  <div className="p-3"><p className="truncate text-sm">{p?.title ?? w.title}</p><p className="font-bold">{formatPrice(p?.price ?? w.price)}</p></div>
                </Link>
                <button onClick={() => toggleWish(w)} aria-label="찜 해제" className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-1 text-red-500">♥</button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
