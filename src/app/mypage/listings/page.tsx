"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/auth";
import { myProducts, updateProduct, deleteProduct } from "@/lib/store";
import { STATUS_LABEL, formatPrice } from "@/lib/constants";
import { useRuntime } from "@/lib/useRuntime";

const cls = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand";

export default function MyListings() {
  const { ready, user } = useUser();
  const refresh = useRuntime();
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [editId, setEditId] = useState<string | null>(null);
  const [f, setF] = useState({ title: "", price: "", description: "" });
  const [err, setErr] = useState("");

  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  if (!ready || !user) return <p className="py-20 text-center text-neutral-500">로그인이 필요한 페이지예요...</p>;

  const all = myProducts();
  const items = filter === "all" ? all : all.filter((p) => p.status === filter);
  const count = (s: string) => all.filter((p) => p.status === s).length;

  function save(id: string) {
    const price = Number(f.price);
    if (f.title.trim().length < 2) return setErr("제목은 2자 이상 입력해 주세요.");
    if (!Number.isInteger(price) || price < 0) return setErr("가격을 올바르게 입력해 주세요.");
    updateProduct(id, { title: f.title.trim(), price, description: f.description });
    setEditId(null); setErr(""); refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">📦 내 게시글 ({all.length})</h1>
        <Link href="/mypage" className="text-sm text-neutral-500 underline">마이페이지</Link>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {[["all", `전체 ${all.length}`], ...Object.entries(STATUS_LABEL).map(([k, v]) => [k, `${v} ${count(k)}`])].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1.5 ${filter === k ? "bg-brand text-white" : "bg-white ring-1 ring-neutral-200"}`}>{l}</button>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-white py-16 text-center text-sm text-neutral-400">해당하는 게시글이 없어요. <Link href="/products/new" className="text-brand underline">판매글 올리기</Link></p>
      ) : (
        <ul className="space-y-3">
          {items.map((p) => (
            <li key={p.id} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.images[0] && <img src={p.images[0]} alt="" className="h-20 w-20 flex-none rounded-lg object-cover" />}
                <div className="min-w-0 flex-1">
                  <Link href={`/product/?id=${p.id}`} className="block truncate font-medium hover:underline">{p.title}</Link>
                  <p className="font-bold text-brand">{formatPrice(p.price)}</p>
                  <p className="text-xs text-neutral-400">{p.created_at.slice(0, 10)} 등록 · {STATUS_LABEL[p.status]}</p>
                </div>
              </div>
              {editId === p.id ? (
                <div className="space-y-2">
                  <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={cls} />
                  <input type="number" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className={cls} />
                  <textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={cls} />
                  {err && <p className="text-sm text-red-600">{err}</p>}
                  <div className="flex gap-2">
                    <button onClick={() => save(p.id)} className="rounded-lg bg-brand px-4 py-1.5 text-sm font-semibold text-white">저장</button>
                    <button onClick={() => { setEditId(null); setErr(""); }} className="rounded-lg border px-4 py-1.5 text-sm">취소</button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <select value={p.status} onChange={(e) => { updateProduct(p.id, { status: e.target.value }); refresh(); }} className="rounded-lg border border-neutral-300 px-2 py-1.5">
                    {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <button onClick={() => { setEditId(p.id); setF({ title: p.title, price: String(p.price), description: p.description }); }} className="rounded-lg border px-3 py-1.5">수정</button>
                  <button onClick={() => { if (confirm("이 게시글을 삭제할까요?")) { deleteProduct(p.id); refresh(); } }} className="rounded-lg border border-red-200 px-3 py-1.5 text-red-600">삭제</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-neutral-400">데모: 이 탭에서 등록한 글만 보여요. Supabase 연결 후에는 내 계정으로 올린 글이 모두 모아져요.</p>
    </div>
  );
}
