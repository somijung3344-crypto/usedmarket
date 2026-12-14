"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser, getOrders } from "@/lib/auth";
import { formatPrice } from "@/lib/constants";

export default function History() {
  const { ready, user } = useUser();
  const router = useRouter();
  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  if (!ready || !user) return <p className="py-20 text-center text-neutral-500">로그인이 필요한 페이지예요...</p>;

  const orders = getOrders(user.email).sort((a, b) => b.at - a.at);
  const sum = (r: string) => orders.filter((o) => o.role === r).reduce((s, o) => s + o.price, 0);
  const cnt = (r: string) => orders.filter((o) => o.role === r).length;
  const groups = new Map<string, typeof orders>();
  for (const o of orders) { const d = new Date(o.at); const k = `${d.getFullYear()}년 ${d.getMonth() + 1}월`; groups.set(k, [...(groups.get(k) ?? []), o]); }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-bold">🧾 거래 기록</h1>
      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-xs text-neutral-500">구매 {cnt("buy")}건</p><p className="text-lg font-extrabold">{formatPrice(sum("buy"))}</p></div>
        <div className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-xs text-neutral-500">판매 {cnt("sell")}건</p><p className="text-lg font-extrabold text-brand">{formatPrice(sum("sell"))}</p></div>
      </div>
      {orders.length === 0 ? <p className="rounded-2xl bg-white py-16 text-center text-sm text-neutral-400">아직 거래 기록이 없어요.</p> :
        [...groups.entries()].map(([month, list]) => (
          <section key={month} className="space-y-1">
            <p className="text-sm font-semibold text-neutral-600">{month}</p>
            <ul className="divide-y rounded-2xl bg-white shadow-sm">
              {list.map((o) => (
                <li key={o.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className={`flex-none rounded px-2 py-0.5 text-xs font-bold ${o.role === "buy" ? "bg-blue-50 text-blue-700" : "bg-green-50 text-green-700"}`}>{o.role === "buy" ? "구매" : "판매"}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/product/?id=${o.productId}`} className="block truncate hover:underline">{o.title}</Link>
                    <p className="text-xs text-neutral-400">{new Date(o.at).toLocaleString("ko-KR")} · {o.role === "buy" ? "결제완료" : "판매완료"}</p>
                  </div>
                  <span className="flex-none font-semibold">{o.role === "buy" ? "-" : "+"}{formatPrice(o.price)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
