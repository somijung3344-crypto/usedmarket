import { getSeed, allProducts } from "./store";
import type { Model, Transaction } from "./types";

export const COND_FACTOR: Record<string, number> = { new: 1.08, like_new: 1.0, used: 0.86, worn: 0.7 };

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/** 제목에서 가장 비슷한 모델을 찾습니다. 키워드가 하나도 맞지 않으면 null. */
export function matchModel(title: string, category?: string): Model | null {
  const t = norm(title);
  if (t.length < 2) return null;
  let best: { m: Model; score: number } | null = null;
  for (const m of getSeed().models) {
    let score = 0;
    if (t.includes(norm(m.name))) score += 10;
    for (const k of m.keywords) if (t.includes(norm(k))) score += Math.min(8, norm(k).length);
    if (category && m.category === category) score += 0.5;
    if (score > 1 && (!best || score > best.score)) best = { m, score };
  }
  return best?.m ?? null;
}

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
const round1k = (n: number) => Math.round(n / 1000) * 1000;

export type Comparable = { price: number; condition: string; date: string; kind: "거래완료" | "판매중"; adjusted: number };

export type Recommendation = {
  model: Model | null;
  low: number; mid: number; high: number;
  count: number;
  confidence: "높음" | "보통" | "낮음" | "없음";
  trend30: number | null; // 최근 30일 시세 변동률 (%)
  comparables: Comparable[];
  message: string;
};

/** 과거 거래가를 '거의 새것' 기준으로 보정한 뒤, 최근 거래에 가중치를 주어 범위를 구합니다. */
export function recommend(title: string, category: string, condition: string): Recommendation {
  const model = matchModel(title, category);
  if (!model) {
    return { model: null, low: 0, mid: 0, high: 0, count: 0, confidence: "없음", trend30: null, comparables: [],
      message: "비슷한 상품 거래 데이터를 찾지 못했어요. 제목에 모델명을 넣으면 정확도가 올라가요." };
  }
  const now = new Date("2026-12-11").getTime();
  const tx: Transaction[] = getSeed().transactions.filter((t) => t.model_id === model.id);
  const comps: Comparable[] = tx.map((t) => ({
    price: t.price, condition: t.condition, date: t.sold_at, kind: "거래완료",
    adjusted: t.price / (COND_FACTOR[t.condition] ?? 1),
  }));
  for (const p of allProducts().filter((p) => p.model_id === model.id && p.status !== "sold")) {
    comps.push({ price: p.price, condition: p.condition, date: p.created_at.slice(0, 10), kind: "판매중",
      adjusted: p.price / (COND_FACTOR[p.condition] ?? 1) });
  }
  // 가중 중앙값: 최근 60일 거래는 2배 비중
  const weighted: number[] = [];
  for (const c of comps) {
    const age = (now - new Date(c.date).getTime()) / 86400000;
    const w = c.kind === "판매중" ? 1 : age <= 60 ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(c.adjusted);
  }
  weighted.sort((a, b) => a - b);
  const f = COND_FACTOR[condition] ?? 1;
  const low = round1k(quantile(weighted, 0.25) * f);
  const mid = round1k(quantile(weighted, 0.5) * f);
  const high = round1k(quantile(weighted, 0.75) * f);

  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const recent = tx.filter((t) => (now - new Date(t.sold_at).getTime()) / 86400000 <= 30).map((t) => t.price / (COND_FACTOR[t.condition] ?? 1));
  const prev = tx.filter((t) => { const a = (now - new Date(t.sold_at).getTime()) / 86400000; return a > 30 && a <= 90; }).map((t) => t.price / (COND_FACTOR[t.condition] ?? 1));
  const trend30 = recent.length >= 3 && prev.length >= 3 ? ((avg(recent) - avg(prev)) / avg(prev)) * 100 : null;

  const n = tx.length;
  const confidence = n >= 20 ? "높음" : n >= 8 ? "보통" : "낮음";
  const msg =
    confidence === "낮음"
      ? `거래 사례가 ${n}건뿐이라 참고용으로만 봐 주세요.`
      : `${model.name}의 최근 거래 ${n}건과 판매 중인 상품을 기준으로 계산했어요.`;
  const sorted = comps.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  return { model, low, mid, high, count: n, confidence, trend30, comparables: sorted, message: msg };
}

export type MarketSeries = {
  model: Model;
  weekly: { week: string; avg: number; count: number }[];
  prices: number[];
  histogram: { range: string; count: number }[];
  stats: { avg: number; median: number; min: number; max: number; count: number; change30: number | null };
  recent: { date: string; price: number; condition: string }[];
};

export function marketSeries(modelId: string, condition?: string): MarketSeries | null {
  const model = getSeed().models.find((m) => m.id === modelId);
  if (!model) return null;
  let tx = getSeed().transactions.filter((t) => t.model_id === modelId);
  if (condition) tx = tx.filter((t) => t.condition === condition);
  if (!tx.length) return { model, weekly: [], prices: [], histogram: [], stats: { avg: 0, median: 0, min: 0, max: 0, count: 0, change30: null }, recent: [] };

  const now = new Date("2026-12-11").getTime();
  // 상태를 섞어 보면 주마다 새것/중고 비중 때문에 그래프가 출렁이므로, '거의 새것' 기준으로 보정해 추이를 그립니다.
  const buckets = new Map<number, number[]>();
  for (const t of tx) {
    const w = Math.floor((now - new Date(t.sold_at).getTime()) / (7 * 86400000));
    const v = condition ? t.price : t.price / (COND_FACTOR[t.condition] ?? 1);
    (buckets.get(w) ?? buckets.set(w, []).get(w)!).push(v);
  }
  const weekly = [...buckets.entries()].sort((a, b) => b[0] - a[0]).map(([w, ps]) => {
    const d = new Date(now - w * 7 * 86400000);
    return { week: `${d.getMonth() + 1}/${d.getDate()}`, avg: Math.round(ps.reduce((a, b) => a + b, 0) / ps.length / 1000) * 1000, count: ps.length };
  });
  const prices = tx.map((t) => t.price).sort((a, b) => a - b);
  const min = prices[0], max = prices[prices.length - 1];
  const step = Math.max(1000, Math.ceil((max - min) / 8 / 10000) * 10000);
  const start = Math.floor(min / step) * step;
  const hist = new Map<number, number>();
  for (const p of prices) {
    const b = Math.floor((p - start) / step);
    hist.set(b, (hist.get(b) ?? 0) + 1);
  }
  const lastB = Math.floor((max - start) / step);
  const histogram = Array.from({ length: lastB + 1 }, (_, b) => ({
    range: `${Math.round((start + b * step) / 10000)}만`, count: hist.get(b) ?? 0,
  }));
  const avgOf = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  const r = tx.filter((t) => (now - new Date(t.sold_at).getTime()) / 86400000 <= 30).map((t) => t.price);
  const p = tx.filter((t) => { const a = (now - new Date(t.sold_at).getTime()) / 86400000; return a > 30 && a <= 90; }).map((t) => t.price);
  return {
    model, weekly, prices, histogram,
    stats: { avg: Math.round(avgOf(prices) / 1000) * 1000, median: Math.round(quantile(prices, 0.5) / 1000) * 1000, min, max, count: prices.length,
      change30: r.length >= 3 && p.length >= 3 ? ((avgOf(r) - avgOf(p)) / avgOf(p)) * 100 : null },
    recent: [...tx].sort((a, b) => b.sold_at.localeCompare(a.sold_at)).slice(0, 8).map((t) => ({ date: t.sold_at, price: t.price, condition: t.condition })),
  };
}
