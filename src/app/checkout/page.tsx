"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { getProduct, getSeller, updateStatus } from "@/lib/store";
import { CONDITIONS, formatPrice } from "@/lib/constants";
import { useUser, getProfile, addOrder } from "@/lib/auth";
import { useRuntime } from "@/lib/useRuntime";
import { useQuery } from "@/lib/useQuery";

const cls = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 outline-none focus:border-brand";

export default function CheckoutPage() {
  return <Suspense fallback={null}><Checkout /></Suspense>;
}

function Checkout() {
  useRuntime();
  const { id } = useQuery();
  const p = id ? getProduct(id) : null;
  const [done, setDone] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", method: "meet", address: "", pay: "safe" });
  const [err, setErr] = useState("");
  const { user } = useUser();
  const prof = user ? getProfile(user.email) : null;

  if (!p) return <p className="py-20 text-center text-neutral-500">상품을 찾을 수 없어요. <Link href="/" className="text-brand underline">홈으로</Link></p>;
  const seller = getSeller(p.seller_id);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim() || !f.phone.trim()) return setErr("이름과 연락처를 입력해 주세요.");
    if (f.method !== "meet" && !f.address.trim()) return setErr(f.method === "cvs" ? "수령할 편의점을 입력해 주세요." : "배송 주소를 입력해 주세요.");
    updateStatus(p!.id, "sold");
    addOrder({ role: "buy", productId: p!.id, title: p!.title, price: p!.price });
    setDone(true);
  }

  if (done) return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      <p className="text-4xl">🎉</p>
      <h1 className="text-xl font-bold">구매 요청이 완료됐어요</h1>
      <p className="text-sm text-neutral-600">{p.title} · {formatPrice(p.price)}<br />판매자 {seller?.nickname}님과 채팅으로 거래 일정을 정해 보세요.</p>
      <p className="text-xs text-neutral-400">데모 화면이라 실제 결제나 주문은 이루어지지 않아요.</p>
      <div className="flex gap-2">
        <Link href={`/chat/?id=${p.id}`} className="flex-1 rounded-lg border border-brand py-2.5 font-semibold text-brand">채팅하기</Link>
        <Link href="/" className="flex-1 rounded-lg bg-brand py-2.5 font-semibold text-white">홈으로</Link>
      </div>
    </div>
  );

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-[1fr_300px]">
      <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">구매하기</h1>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="mb-1 block text-sm font-medium">이름</label><input value={f.name} onChange={(e) => set("name", e.target.value)} className={cls} /></div>
          <div><label className="mb-1 block text-sm font-medium">연락처</label><input value={f.phone} onChange={(e) => set("phone", e.target.value)} className={cls} placeholder="010-0000-0000" /></div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">거래 방법</label>
          <select value={f.method} onChange={(e) => set("method", e.target.value)} className={cls}>
            <option value="meet">직거래 ({p.region || "지역 협의"})</option>
            <option value="delivery">택배 거래</option>
            <option value="cvs">편의점 택배 (반값택배)</option>
          </select>
        </div>
        {f.method !== "meet" && <div><label className="mb-1 block text-sm font-medium">{f.method === "cvs" ? "수령 편의점" : "배송 주소"}</label><input value={f.address} onChange={(e) => set("address", e.target.value)} className={cls} />
          {user ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {(f.method === "cvs" ? (prof?.stores ?? []).map((x) => ({ id: x.id, label: x.label, v: `${x.brand} ${x.branch}` })) : (prof?.regions ?? []).map((x) => ({ id: x.id, label: x.label, v: x.value }))).map((x) => (
                <button type="button" key={x.id} onClick={() => set("address", x.v)} className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">📥 {x.label} 불러오기</button>
              ))}
              <Link href="/mypage" className="text-xs text-neutral-400 underline">마이페이지에서 {f.method === "cvs" ? "편의점" : "지역"} 등록</Link>
            </div>
          ) : <p className="mt-1 text-xs text-neutral-400"><Link href="/login" className="underline">로그인</Link>하면 저장한 {f.method === "cvs" ? "편의점" : "지역"}을 불러올 수 있어요.</p>}
        </div>}
        <div>
          <label className="mb-1 block text-sm font-medium">결제 방법</label>
          <select value={f.pay} onChange={(e) => set("pay", e.target.value)} className={cls}>
            <option value="safe">안전결제 (권장)</option>
            <option value="onsite">현장 결제</option>
          </select>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="w-full rounded-lg bg-brand py-3 font-semibold text-white">{formatPrice(p.price)} 구매 요청하기</button>
      </form>
      <aside className="h-fit space-y-2 rounded-2xl bg-white p-5 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.images[0] && <img src={p.images[0]} alt="" className="w-full rounded-lg object-cover" />}
        <p className="font-medium">{p.title}</p>
        <p className="text-xs text-neutral-500">{CONDITIONS[p.condition]} · 판매자 {seller?.nickname}</p>
        <p className="text-xl font-extrabold text-brand">{formatPrice(p.price)}</p>
      </aside>
    </div>
  );
}
