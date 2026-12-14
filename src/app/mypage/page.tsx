"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser, logout, getProfile, saveProfile, getOrders, uid, type Profile } from "@/lib/auth";
import { formatPrice } from "@/lib/constants";

const cls = "rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand";
const BANKS = ["국민", "신한", "우리", "하나", "농협", "카카오뱅크", "토스뱅크", "기업", "새마을금고"];
const BRANDS = ["CU", "GS25", "세븐일레븐", "이마트24"];
const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-bold">{title}</h2>{children}</section>
);

export default function MyPage() {
  const { ready, user } = useUser();
  const router = useRouter();
  const [p, setP] = useState<Profile>({ accounts: [], regions: [], stores: [] });
  const [tab, setTab] = useState<"buy" | "sell">("buy");
  const [ct, setCt] = useState({ name: "", phone: "" });
  const [saved, setSaved] = useState(false);
  const [acc, setAcc] = useState({ bank: BANKS[0], number: "", holder: "" });
  const [reg, setReg] = useState({ label: "", value: "" });
  const [st, setSt] = useState({ label: "", brand: BRANDS[0], branch: "" });

  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  useEffect(() => { if (user) { const pr = getProfile(user.email); setP(pr); setCt(pr.contact ?? { name: "", phone: "" }); } }, [user]);
  if (!ready || !user) return <p className="py-20 text-center text-neutral-500">로그인이 필요한 페이지예요...</p>;

  const update = (np: Profile) => { setP(np); saveProfile(user.email, np); };
  const orders = getOrders(user.email).filter((o) => o.role === tab);
  const groups = new Map<string, typeof orders>();
  for (const o of orders) { const d = new Date(o.at); const k = `${d.getFullYear()}년 ${d.getMonth() + 1}월`; groups.set(k, [...(groups.get(k) ?? []), o]); }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm">
        <div><h1 className="text-xl font-bold">👤 {user.nickname}</h1><p className="text-sm text-neutral-500">{user.email}</p></div>
        <button onClick={() => { logout(); router.push("/"); }} className="rounded-lg border px-3 py-1.5 text-sm">로그아웃</button>
      </div>

      <Card title="🧾 거래 내역">
        <div className="grid grid-cols-2 rounded-lg bg-neutral-100 p-1 text-sm font-medium">
          {(["buy", "sell"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-md py-2 ${tab === t ? "bg-white shadow-sm" : "text-neutral-500"}`}>{t === "buy" ? "구매한 물품" : "판매한 물품"}</button>)}
        </div>
        {orders.length === 0 ? <p className="py-4 text-center text-sm text-neutral-400">{tab === "buy" ? "구매 내역이 없어요." : "판매 내역이 없어요. 내 상품을 '거래완료'로 바꾸면 여기에 기록돼요."}</p> :
          [...groups.entries()].map(([month, list]) => (
            <div key={month}>
              <p className="mb-1 text-sm font-semibold text-neutral-600">{month} {tab === "buy" ? "구매" : "판매"} 물품 ({list.length}건)</p>
              <ul className="divide-y rounded-lg border">
                {list.map((o) => (
                  <li key={o.id} className="flex items-center justify-between px-3 py-2 text-sm">
                    <Link href={`/product/?id=${o.productId}`} className="truncate hover:underline">{o.title}</Link>
                    <span className="ml-3 flex-none font-medium">{formatPrice(o.price)} <span className="ml-2 text-xs text-neutral-400">{new Date(o.at).toLocaleDateString("ko-KR")}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </Card>

      <Card title="📇 구매자 기본 정보">
        <p className="text-xs text-neutral-500">구매하기 화면에서 "불러오기" 버튼으로 한 번에 채울 수 있어요.</p>
        <div className="flex flex-wrap gap-2">
          <input placeholder="이름" value={ct.name} onChange={(e) => { setCt({ ...ct, name: e.target.value }); setSaved(false); }} className={`${cls} w-32`} />
          <input placeholder="연락처 (010-0000-0000)" value={ct.phone} onChange={(e) => { setCt({ ...ct, phone: e.target.value }); setSaved(false); }} className={`${cls} flex-1`} />
          <button onClick={() => { if (!ct.name.trim() || !/^[\d-]{9,13}$/.test(ct.phone.trim())) return alert("이름과 연락처(숫자)를 확인해 주세요."); update({ ...p, contact: { name: ct.name.trim(), phone: ct.phone.trim() } }); setSaved(true); }} className="rounded-lg bg-brand px-4 text-sm font-semibold text-white">{saved ? "저장됨 ✓" : "저장"}</button>
        </div>
      </Card>

      <Card title="🏦 내 계좌">
        {p.accounts.map((a) => (
          <div key={a.id} className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2 text-sm">
            <span>{a.bank} {a.number} ({a.holder})</span>
            <button onClick={() => update({ ...p, accounts: p.accounts.filter((x) => x.id !== a.id) })} className="text-xs text-red-600">삭제</button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <select value={acc.bank} onChange={(e) => setAcc({ ...acc, bank: e.target.value })} className={cls}>{BANKS.map((b) => <option key={b}>{b}</option>)}</select>
          <input placeholder="계좌번호" value={acc.number} onChange={(e) => setAcc({ ...acc, number: e.target.value })} className={`${cls} flex-1`} />
          <input placeholder="예금주" value={acc.holder} onChange={(e) => setAcc({ ...acc, holder: e.target.value })} className={`${cls} w-28`} />
          <button onClick={() => { if (!/^[\d-]{8,20}$/.test(acc.number) || !acc.holder.trim()) return alert("계좌번호(숫자)와 예금주를 확인해 주세요."); update({ ...p, accounts: [...p.accounts, { id: uid(), ...acc, holder: acc.holder.trim() }] }); setAcc({ ...acc, number: "", holder: "" }); }} className="rounded-lg bg-brand px-4 text-sm font-semibold text-white">추가</button>
        </div>
      </Card>

      <Card title="📍 내 지역">
        {p.regions.map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2 text-sm">
            <span><b>{r.label}</b> · {r.value}</span>
            <button onClick={() => update({ ...p, regions: p.regions.filter((x) => x.id !== r.id) })} className="text-xs text-red-600">삭제</button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <input placeholder="이름 (집, 회사)" value={reg.label} onChange={(e) => setReg({ ...reg, label: e.target.value })} className={`${cls} w-32`} />
          <input placeholder="예) 서울 강남구 역삼동" value={reg.value} onChange={(e) => setReg({ ...reg, value: e.target.value })} className={`${cls} flex-1`} />
          <button onClick={() => { if (!reg.value.trim()) return; update({ ...p, regions: [...p.regions, { id: uid(), label: reg.label.trim() || "내 지역", value: reg.value.trim() }] }); setReg({ label: "", value: "" }); }} className="rounded-lg bg-brand px-4 text-sm font-semibold text-white">추가</button>
        </div>
      </Card>

      <Card title="🏪 반값택배 수령 편의점">
        {p.stores.map((s) => (
          <div key={s.id} className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2 text-sm">
            <span><b>{s.label}</b> · {s.brand} {s.branch}</span>
            <button onClick={() => update({ ...p, stores: p.stores.filter((x) => x.id !== s.id) })} className="text-xs text-red-600">삭제</button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <input placeholder="이름 (집 앞)" value={st.label} onChange={(e) => setSt({ ...st, label: e.target.value })} className={`${cls} w-28`} />
          <select value={st.brand} onChange={(e) => setSt({ ...st, brand: e.target.value })} className={cls}>{BRANDS.map((b) => <option key={b}>{b}</option>)}</select>
          <input placeholder="지점명 (예: 역삼점)" value={st.branch} onChange={(e) => setSt({ ...st, branch: e.target.value })} className={`${cls} flex-1`} />
          <button onClick={() => { if (!st.branch.trim()) return; update({ ...p, stores: [...p.stores, { id: uid(), ...st, label: st.label.trim() || "내 편의점", branch: st.branch.trim() }] }); setSt({ ...st, label: "", branch: "" }); }} className="rounded-lg bg-brand px-4 text-sm font-semibold text-white">추가</button>
        </div>
      </Card>
    </div>
  );
}
