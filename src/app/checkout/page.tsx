"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { getProduct, getSeller, markSold } from "@/lib/store";
import { CONDITIONS, formatPrice } from "@/lib/constants";
import { useUser, getProfile, addOrder } from "@/lib/auth";
import { useRuntime } from "@/lib/useRuntime";
import { useQuery } from "@/lib/useQuery";
import { Icon } from "@/components/Icon";

const cls = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 outline-none focus:border-brand";
const PAYS = [["card", "신용/체크카드", "card"], ["bank", "계좌이체", "bank"], ["easy", "간편결제", "phone"]] as const;

export default function CheckoutPage() {
  return <Suspense fallback={null}><Checkout /></Suspense>;
}

function Checkout() {
  useRuntime();
  const { id } = useQuery();
  const p = id ? getProduct(id) : null;
  const [step, setStep] = useState<"form" | "pay" | "wait" | "done">("form");
  const [f, setF] = useState({ name: "", phone: "", method: "meet", address: "" });
  const [pay, setPay] = useState<"card" | "bank" | "easy">("card");
  const [card, setCard] = useState({ no: "", exp: "", pw: "" });
  const [err, setErr] = useState("");
  const { user } = useUser();
  const prof = user ? getProfile(user.email) : null;

  if (!p) return <p className="py-20 text-center text-neutral-500">상품을 찾을 수 없어요. <Link href="/" className="text-brand underline">홈으로</Link></p>;
  const seller = getSeller(p.seller_id);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));
  const sold = p.status === "sold" && step !== "done" && step !== "wait";

  if (sold) return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      <Icon name="ban" className="mx-auto block h-10 w-10 text-neutral-400" /><h1 className="text-xl font-bold">이미 판매완료된 상품이에요</h1>
      <Link href="/" className="block rounded-lg bg-brand py-2.5 font-semibold text-white">다른 상품 보기</Link>
    </div>
  );

  function toPay(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim() || !f.phone.trim()) return setErr("이름과 연락처를 입력해 주세요.");
    if (f.method !== "meet" && !f.address.trim()) return setErr(f.method === "cvs" ? "수령할 편의점을 입력해 주세요." : "배송 주소를 입력해 주세요.");
    setErr(""); setStep("pay");
  }
  function doPay() {
    if (pay === "card" && (card.no.replace(/\D/g, "").length < 12 || !card.exp.trim() || card.pw.length < 2)) return setErr("카드 정보를 입력해 주세요. (데모: 아무 숫자나 가능)");
    setErr(""); setStep("wait");
    setTimeout(() => {
      markSold(p!.id);
      addOrder({ role: "buy", productId: p!.id, title: p!.title, price: p!.price });
      setStep("done");
    }, 1500);
  }

  if (step === "done") return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      <Icon name="check" className="mx-auto block h-10 w-10 text-green-600" />
      <h1 className="text-xl font-bold">결제가 완료됐어요</h1>
      <p className="text-sm text-neutral-600">{p.title} · {formatPrice(p.price)}<br />이 상품은 <b>판매완료</b>로 바뀌었어요. 판매자 {seller?.nickname}님과 채팅으로 거래 일정을 정해 보세요.</p>
      <p className="text-xs text-neutral-400">{user ? "마이페이지 › 거래 기록에서 확인할 수 있어요." : "로그인하면 거래 기록에 남아요."} 데모 결제라 실제로 돈이 빠져나가지 않아요.</p>
      <div className="flex gap-2">
        <Link href={`/chat/?id=${p.id}`} className="flex-1 rounded-lg border border-brand py-2.5 font-semibold text-brand">채팅하기</Link>
        <Link href={user ? "/mypage/history" : "/"} className="flex-1 rounded-lg bg-brand py-2.5 font-semibold text-white">{user ? "거래 기록" : "홈으로"}</Link>
      </div>
    </div>
  );

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-[1fr_300px]">
      <form onSubmit={toPay} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">구매하기</h1>
        {user && (prof?.contact?.name
          ? <button type="button" onClick={() => setF((s) => ({ ...s, name: prof.contact!.name, phone: prof.contact!.phone }))} className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">내 정보 불러오기 ({prof.contact.name})</button>
          : <p className="text-xs text-neutral-400"><Link href="/mypage" className="underline">마이페이지</Link>에 이름·연락처를 저장해 두면 불러올 수 있어요.</p>)}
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
                <button type="button" key={x.id} onClick={() => set("address", x.v)} className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">{x.label} 불러오기</button>
              ))}
              <Link href="/mypage" className="text-xs text-neutral-400 underline">마이페이지에서 {f.method === "cvs" ? "편의점" : "지역"} 등록</Link>
            </div>
          ) : <p className="mt-1 text-xs text-neutral-400"><Link href="/login" className="underline">로그인</Link>하면 저장한 {f.method === "cvs" ? "편의점" : "지역"}을 불러올 수 있어요.</p>}
        </div>}
        {err && step === "form" && <p className="text-sm text-red-600">{err}</p>}
        <button className="w-full rounded-lg bg-brand py-3 font-semibold text-white">{formatPrice(p.price)} 결제하기</button>
      </form>
      <aside className="h-fit space-y-2 rounded-2xl bg-white p-5 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.images[0] && <img src={p.images[0]} alt="" className="w-full rounded-lg object-cover" />}
        <p className="font-medium">{p.title}</p>
        <p className="text-xs text-neutral-500">{CONDITIONS[p.condition]} · 판매자 {seller?.nickname}</p>
        <p className="text-xl font-extrabold text-brand">{formatPrice(p.price)}</p>
      </aside>

      {(step === "pay" || step === "wait") && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            {step === "wait" ? (
              <div className="space-y-3 py-8 text-center"><Icon name="clock" className="mx-auto block h-8 w-8 animate-pulse text-neutral-400" /><p className="font-semibold">결제 처리 중...</p></div>
            ) : (
              <>
                <div className="flex items-center justify-between"><h2 className="text-lg font-bold">결제하기 <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-500">DEMO</span></h2><button onClick={() => { setStep("form"); setErr(""); }} className="text-neutral-400">✕</button></div>
                <div className="rounded-xl bg-neutral-50 p-3 text-sm"><p className="truncate">{p.title}</p><p className="text-xl font-extrabold text-brand">{formatPrice(p.price)}</p></div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {PAYS.map(([k, l, ic]) => <button key={k} type="button" onClick={() => setPay(k)} className={`rounded-lg border px-1 py-2 ${pay === k ? "border-brand bg-brand-soft font-semibold text-brand" : "border-neutral-300"}`}><Icon name={ic} className="mx-auto mb-1 block h-5 w-5" />{l}</button>)}
                </div>
                {pay === "card" && (
                  <div className="space-y-2">
                    <input value={card.no} onChange={(e) => setCard({ ...card, no: e.target.value })} placeholder="카드번호 (데모: 아무 숫자 12자리)" inputMode="numeric" className={cls} />
                    <div className="grid grid-cols-2 gap-2"><input value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} placeholder="유효기간 MM/YY" className={cls} /><input value={card.pw} onChange={(e) => setCard({ ...card, pw: e.target.value })} type="password" placeholder="비밀번호 앞 2자리" maxLength={2} className={cls} /></div>
                  </div>
                )}
                {pay === "bank" && <p className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">데모 가상계좌: 000-0000-0000 (실제 입금 불필요)</p>}
                {pay === "easy" && <p className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">간편결제 앱 인증 없이 데모로 바로 결제돼요.</p>}
                {err && <p className="text-sm text-red-600">{err}</p>}
                <button onClick={doPay} className="w-full rounded-lg bg-brand py-3 font-semibold text-white">{formatPrice(p.price)} 결제하기</button>
                <p className="text-center text-[11px] text-neutral-400">실제 결제가 아닌 시연용 화면이에요. 카드 정보는 저장되지 않아요.</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
