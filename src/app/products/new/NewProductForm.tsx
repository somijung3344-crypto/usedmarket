"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { addProduct, getMe } from "@/lib/store";
import { useUser } from "@/lib/auth";
import { matchModel, recommend } from "@/lib/pricing";
import { assessRisk } from "@/lib/risk";
import { useRuntime } from "@/lib/useRuntime";
import { Icon } from "@/components/Icon";

type Rec = {
  model: { id: string; name: string } | null; low: number; mid: number; high: number; count: number;
  confidence: string; trend30: number | null; message: string;
};
type Risk = { score: number; level: "낮음" | "주의" | "높음"; reasons: { label: string; points: number; detail: string }[] };

const cls = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 outline-none focus:border-brand";
const won = (n: number) => n.toLocaleString("ko-KR") + "원";

function Submit({ pending }: { pending: boolean }) {
  return <button disabled={pending} className="w-full rounded-lg bg-brand py-3 font-semibold text-white disabled:opacity-60">{pending ? "등록 중..." : "등록하기"}</button>;
}

// 사진을 640px JPEG 로 줄여 업로드용 Blob 으로 만듭니다.
function toBlob(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => resolve(b), "image/jpeg", 0.8);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export default function NewProductForm({ categories, conditions }: { categories: string[]; conditions: Record<string, string> }) {
  useRuntime();
  const { ready, user } = useUser();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") ?? "").trim();
    const price = Number(fd.get("price"));
    if (title.length < 2) return setError("제목은 2자 이상 입력해 주세요.");
    if (!Number.isInteger(price) || price < 0) return setError("가격을 올바르게 입력해 주세요.");
    setPending(true); setError(null);
    const blobs: Blob[] = [];
    for (const file of (fd.getAll("images") as File[]).slice(0, 5)) {
      if (file && file.size > 0 && file.type.startsWith("image/")) { const b = await toBlob(file); if (b) blobs.push(b); }
    }
    try {
      const p = await addProduct({
        title, price, category: f.category, condition: f.condition, region: String(fd.get("region") ?? "").trim(),
        description: f.description.trim(), status: "available",
        model_id: matchModel(title, f.category)?.id ?? null,
      }, blobs);
      router.push(`/product/?id=${p.id}`);
    } catch (e) {
      setPending(false); setError(e instanceof Error ? e.message : "등록 중 오류가 발생했어요.");
    }
  }
  const [f, setF] = useState({ title: "", category: categories[0], condition: "like_new", price: "", description: "" });
  const [imgCount, setImgCount] = useState(0);
  const [rec, setRec] = useState<Rec | null>(null);
  const [risk, setRisk] = useState<Risk | null>(null);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    if (f.title.trim().length < 2) { setRec(null); return; }
    const t = setTimeout(() => setRec(recommend(f.title, f.category, f.condition)), 350);
    return () => clearTimeout(t);
  }, [f.title, f.category, f.condition]); // eslint-disable-line

  useEffect(() => {
    if (f.title.trim().length < 2) { setRisk(null); return; }
    const t = setTimeout(() => {
      const me = getMe();
      setRisk(assessRisk({
        title: f.title, description: f.description, price: Number(f.price) || 0, category: f.category, condition: f.condition,
        seller: me ? { joined_days_ago: me.joined_days_ago, listings_today: me.listings_today } : null, imageCount: imgCount,
      }));
    }, 450);
    return () => clearTimeout(t);
  }, [f, imgCount]);

  if (ready && !user) return (
    <div className="mx-auto max-w-md space-y-3 rounded-2xl bg-white p-8 text-center shadow-sm">
      <Icon name="lock" className="mx-auto block h-8 w-8 text-neutral-500" /><p className="font-semibold">상품을 올리려면 로그인이 필요해요.</p>
      <Link href="/login" className="block rounded-lg bg-brand py-2.5 font-semibold text-white">로그인 / 회원가입</Link>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <form onSubmit={onSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium">사진 (최대 5장)</label>
          <input name="images" type="file" accept="image/*" multiple className="text-sm" onChange={(e) => setImgCount(e.target.files?.length ?? 0)} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">제목</label>
          <input name="title" required minLength={2} maxLength={80} value={f.title} onChange={(e) => set("title", e.target.value)} className={cls} placeholder="예) 아이패드 에어 4 64GB" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">카테고리</label>
            <select name="category" value={f.category} onChange={(e) => set("category", e.target.value)} className={cls}>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">상태</label>
            <select name="condition" value={f.condition} onChange={(e) => set("condition", e.target.value)} className={cls}>
              {Object.entries(conditions).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">가격 (원)</label>
            <input name="price" type="number" min={0} required value={f.price} onChange={(e) => set("price", e.target.value)} className={cls} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">거래 지역</label>
            <input name="region" className={cls} placeholder="예) 서울 강남구" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">설명</label>
          <textarea name="description" rows={6} value={f.description} onChange={(e) => set("description", e.target.value)} className={cls} placeholder="상품 상태, 구매 시기, 거래 방법 등을 적어 주세요." />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Submit pending={pending} />
      </form>

      <aside className="space-y-4">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-orange-100">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><Icon name="bulb" className="h-5 w-5 text-brand" />AI 적정가 추천</h2>
          {!rec ? (
            <p className="text-sm text-neutral-400">제목을 입력하면 추천 가격이 나타나요.</p>
          ) : !rec.model ? (
            <p className="text-sm text-neutral-500">{rec.message}</p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-neutral-500">인식된 상품: <b className="text-neutral-800">{rec.model.name}</b></p>
              <div>
                <p className="text-3xl font-extrabold text-brand">{won(rec.mid)}</p>
                <p className="text-sm text-neutral-500">추천 범위 {won(rec.low)} ~ {won(rec.high)}</p>
              </div>
              <button type="button" onClick={() => set("price", String(rec.mid))} className="w-full rounded-lg bg-brand-soft py-2 text-sm font-semibold text-brand">추천가 적용하기</button>
              <p className="text-xs text-neutral-500">
                신뢰도 <b>{rec.confidence}</b> · {rec.message}
                {rec.trend30 !== null && <> 최근 30일 시세는 {rec.trend30 > 0 ? "▲" : "▼"} {Math.abs(rec.trend30).toFixed(1)}% 변했어요.</>}
              </p>
              <Link href={`/market?model=${rec.model.id}`} target="_blank" className="block text-xs font-medium text-brand underline">시세 그래프 보기</Link>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-neutral-100">
          <h2 className="mb-3 font-bold"><Icon name="shield" className="mr-1.5 inline-block h-4 w-4 align-[-3px]" />게시글 위험 점검</h2>
          {!risk ? (
            <p className="text-sm text-neutral-400">작성 내용을 자동으로 점검해요.</p>
          ) : risk.reasons.length === 0 ? (
            <p className="text-sm text-green-700">특별한 위험 신호가 없어요.</p>
          ) : (
            <div className="space-y-2">
              <p className={`text-sm font-bold ${risk.level === "높음" ? "text-red-600" : "text-amber-600"}`}>
                {risk.level === "높음" ? "위험 의심 게시글로 분류될 수 있어요" : "주의 알림이 표시될 수 있어요"} ({risk.score}점)
              </p>
              <ul className="space-y-1.5 text-xs text-neutral-600">
                {risk.reasons.map((r) => (
                  <li key={r.label}><b className="text-neutral-800">{r.label}</b> · {r.detail}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}
