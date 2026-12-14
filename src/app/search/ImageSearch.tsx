"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { withBase } from "@/lib/base";
import { Icon } from "@/components/Icon";

type Item = { id: string; title: string; price: number; image: string; modelId: string | null };
type Hit = Item & { score: number };

const CACHE_KEY = "um:emb:v1";
const won = (n: number) => n.toLocaleString("ko-KR") + "원";

// 추론은 Web Worker 에서 실행해 화면이 멈추지 않게 합니다.
type Embed = (url: string) => Promise<number[]>;
let embedder: Embed | null = null;

function getEmbedder(onProgress: (m: string) => void): Embed {
  if (embedder) return embedder;
  const worker = new Worker(withBase("/clip-worker.mjs"), { type: "module" });
  const pending = new Map<number, { ok: (v: number[]) => void; fail: (e: Error) => void }>();
  let seq = 0;
  worker.onmessage = (e: MessageEvent) => {
    const d = e.data;
    if (d.progress) return onProgress(d.progress);
    const h = pending.get(d.id);
    if (!h) return;
    pending.delete(d.id);
    d.error ? h.fail(new Error(d.error)) : h.ok(d.vec);
  };
  worker.onerror = (e) => {
    pending.forEach((h) => h.fail(new Error(e.message || "worker error")));
    pending.clear();
    embedder = null;
  };
  embedder = (url) =>
    new Promise((ok, fail) => {
      const id = ++seq;
      pending.set(id, { ok, fail });
      worker.postMessage({ id, url: new URL(url, location.href).href });
    });
  return embedder;
}

// CLIP 이미지 코사인 유사도는 비슷하지 않은 물건도 0.8 이상으로 나오는 경우가 많아, 0.82~1.0 구간을 0~100%로 늘려 보여 줍니다.
const toPercent = (cos: number) => Math.max(0, Math.min(100, Math.round(((cos - 0.82) / 0.18) * 100)));
const tier = (pct: number) => (pct >= 80 ? "매우 비슷" : pct >= 55 ? "비슷" : pct >= 40 ? "조금 비슷" : "비슷하지 않음");

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

export default function ImageSearch({ items }: { items: Item[] }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function run(url: string) {
    setBusy(true); setErr(""); setHits(null); setPreview(url);
    try {
      const embed = getEmbedder(setStatus);
      setStatus("사진을 분석하는 중...");
      const q = await embed(url);

      let cache: Record<string, number[]> = {};
      try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}"); } catch {}
      const missing = items.filter((i) => !cache[i.id]);
      for (let k = 0; k < missing.length; k++) {
        setStatus(`상품 사진 분석 중 ${k + 1}/${missing.length} (최초 1회만 걸려요)`);
        cache[missing[k].id] = (await embed(missing[k].image)).map((x) => Math.round(x * 1e4) / 1e4);
      }
      if (missing.length) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch {} }

      const ranked = items
        .map((i) => ({ ...i, score: dot(q, cache[i.id]) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 12);
      setHits(ranked);
      setStatus("");
    } catch (e) {
      setErr("분석 중 오류가 발생했어요: " + (e instanceof Error ? e.message : String(e)));
      embedder = null;
    } finally {
      setBusy(false);
    }
  }

  const onFile = (f?: File) => { if (f) run(URL.createObjectURL(f)); };
  const top = hits?.slice(0, 5) ?? [];
  const votes = new Map<string, number>();
  top.forEach((h) => h.modelId && votes.set(h.modelId, (votes.get(h.modelId) ?? 0) + h.score));
  const topModel = [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <button disabled={busy} onClick={() => fileRef.current?.click()} className="rounded-xl bg-brand px-6 py-3 font-semibold text-white disabled:opacity-60">
            <Icon name="camera" className="mr-2 inline-block h-5 w-5 align-[-4px]" />사진 선택하기
          </button>
          {preview && /* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt="검색 사진" className="h-24 w-24 rounded-lg object-cover ring-1 ring-neutral-200" />}
          <div className="text-sm text-neutral-600">{busy ? status || "분석 중..." : "휴대폰, 노트북, 신발, 가구 등 상품 사진을 올려 보세요."}</div>
        </div>
        <div className="mt-5 border-t pt-4">
          <p className="mb-2 text-xs text-neutral-500">사진이 없다면 샘플로 시험해 보세요</p>
          <div className="flex gap-2 overflow-x-auto">
            {[...new Map(items.map((i) => [i.modelId, i])).values()].slice(0, 10).map((i) => (
              <button key={i.id} disabled={busy} onClick={() => run(i.image)} title={i.title}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.image} alt={i.title} className="h-16 w-16 flex-none rounded-lg object-cover ring-1 ring-neutral-200 hover:ring-brand" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {err && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}

      {hits && (
        <>
          {topModel && (
            <p className="text-sm text-neutral-600">
              가장 비슷한 상품 종류의 시세가 궁금하다면 <Link href={`/market?model=${topModel}`} className="font-semibold text-brand underline">시세 그래프 보기</Link>
            </p>
          )}
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {hits.map((h) => (
              <li key={h.id}>
                <Link href={`/product/?id=${h.id}`} className="block overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-neutral-100 hover:shadow-md">
                  <div className="relative aspect-square">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={h.image} alt={h.title} className="h-full w-full object-cover" />
                    <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-xs font-bold text-white">{tier(toPercent(h.score))} · {toPercent(h.score)}%</span>
                  </div>
                  <div className="p-3"><p className="truncate text-sm">{h.title}</p><p className="font-bold">{won(h.price)}</p></div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
