"use client";

import { Suspense } from "react";
import { useQuery } from "@/lib/useQuery";
import { getSeed } from "@/lib/store";
import { marketSeries } from "@/lib/pricing";
import { CONDITIONS } from "@/lib/constants";
import MarketView from "./MarketView";

export default function MarketPage() {
  return <Suspense fallback={null}><Market /></Suspense>;
}

function Market() {
  const searchParams = useQuery();
  const models = getSeed().models;
  const modelId = models.some((m) => m.id === searchParams.model) ? searchParams.model! : models[0].id;
  const cond = searchParams.cond && CONDITIONS[searchParams.cond] ? searchParams.cond : undefined;
  const series = marketSeries(modelId, cond)!;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">중고 시세 분석</h1>
        <p className="text-sm text-neutral-500">최근 6개월 거래 완료 가격 기준 (데모 데이터)</p>
      </div>
      <form className="flex flex-wrap gap-2">
        <select name="model" defaultValue={modelId} className="rounded-lg border border-neutral-300 bg-white px-3 py-2.5">
          {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select name="cond" defaultValue={cond ?? ""} className="rounded-lg border border-neutral-300 bg-white px-3 py-2.5">
          <option value="">모든 상태</option>
          {Object.entries(CONDITIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="rounded-lg bg-neutral-900 px-5 py-2.5 font-medium text-white">조회</button>
      </form>
      <MarketView series={series} conditionLabel={cond ? CONDITIONS[cond] : "모든 상태"} />
    </div>
  );
}
