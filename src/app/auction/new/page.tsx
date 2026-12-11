"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAuction } from "@/lib/auction";
import { useTick } from "@/lib/useTick";

const cls = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 outline-none focus:border-brand";
const DURATIONS: [string, number][] = [["3분 (시연용)", 3], ["30분", 30], ["1시간", 60], ["6시간", 360], ["24시간", 1440], ["3일", 4320]];

function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => resolve("");
    img.src = url;
  });
}

export default function NewAuction() {
  useTick();
  const router = useRouter();
  const [f, setF] = useState({ title: "", desc: "", price: "", minutes: "30" });
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(f.price);
    if (f.title.trim().length < 2) return setErr("제목은 2자 이상 입력해 주세요.");
    if (!Number.isInteger(price) || price < 1000) return setErr("시작 가격은 1,000원 이상으로 입력해 주세요.");
    const image = file ? await toDataUrl(file) : "";
    try {
      const a = createAuction({ title: f.title.trim(), desc: f.desc.trim(), image, startPrice: price, minutes: Number(f.minutes) });
      router.push(`/auction/view/?id=${a.id}`);
    } catch { setErr("저장 공간이 부족해요. 사진을 줄여서 다시 시도해 주세요."); }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold">경매 등록</h1>
      <div><label className="mb-1 block text-sm font-medium">사진</label><input type="file" accept="image/*" className="text-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
      <div><label className="mb-1 block text-sm font-medium">제목</label><input value={f.title} onChange={(e) => set("title", e.target.value)} className={cls} maxLength={80} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="mb-1 block text-sm font-medium">시작 가격 (원)</label><input type="number" value={f.price} onChange={(e) => set("price", e.target.value)} className={cls} /></div>
        <div><label className="mb-1 block text-sm font-medium">경매 기간</label>
          <select value={f.minutes} onChange={(e) => set("minutes", e.target.value)} className={cls}>{DURATIONS.map(([l, m]) => <option key={m} value={m}>{l}</option>)}</select></div>
      </div>
      <div><label className="mb-1 block text-sm font-medium">설명</label><textarea rows={5} value={f.desc} onChange={(e) => set("desc", e.target.value)} className={cls} /></div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button className="w-full rounded-lg bg-brand py-3 font-semibold text-white">경매 시작하기</button>
    </form>
  );
}
