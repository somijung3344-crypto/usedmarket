"use client";

import { Suspense } from "react";
import Link from "next/link";
import { allProducts, getProduct, getSeller, getModel, isMine } from "@/lib/store";
import { CONDITIONS, STATUS_LABEL, formatPrice } from "@/lib/constants";
import { DANGER_SCORE, TRUST_UNKNOWN, riskForProduct } from "@/lib/risk";
import { recommend } from "@/lib/pricing";
import { updateStatus } from "@/lib/store";
import { useRuntime } from "@/lib/useRuntime";
import { useQuery } from "@/lib/useQuery";
import { BuyChatButtons } from "@/components/BuyChatButtons";
import { StatusStamp } from "@/components/StatusStamp";
import { Icon } from "@/components/Icon";

export default function ProductPage() {
  return <Suspense fallback={null}><Product /></Suspense>;
}

function Product() {
  const refresh = useRuntime();
  const { id } = useQuery();
  const p = id ? getProduct(id) : null;
  if (!p) return <p className="py-20 text-center text-neutral-500">상품을 찾을 수 없어요. <Link href="/" className="text-brand underline">홈으로</Link></p>;
  const seller = getSeller(p.seller_id);
  const model = getModel(p.model_id);
  const risk = riskForProduct(p.id);
  const rec = model ? recommend(p.title, p.category, p.condition) : null;
  const similar = allProducts().filter((x) => x.id !== p.id && x.model_id && x.model_id === p.model_id && x.status !== "sold").slice(0, 4);

  const ratio = rec && rec.mid ? p.price / rec.mid : null;
  const verdict = ratio === null ? null : ratio < 0.7 ? ["시세보다 많이 저렴해요", "text-amber-700"] : ratio < 0.93 ? ["시세보다 저렴해요", "text-green-700"] : ratio <= 1.1 ? ["적정 가격이에요", "text-green-700"] : ["시세보다 비싸요", "text-red-600"];

  return (
    <div className="space-y-6">
      {risk && risk.level !== "낮음" && (
        <section className={`rounded-xl p-4 ${risk.level === "높음" ? "bg-red-50 ring-1 ring-red-200" : "bg-amber-50 ring-1 ring-amber-200"}`}>
          <p className={`font-bold ${risk.level === "높음" ? "text-red-700" : "text-amber-800"}`}>
            <Icon name="warn" className="mr-1.5 inline-block h-4 w-4 align-[-3px]" />{risk.level === "높음" ? "사기 위험이 의심되는 게시글이에요" : "거래 전에 확인해 주세요"}
          </p>
          <ul className="mt-2 space-y-1 text-sm text-neutral-700">
            {risk.reasons.map((r) => <li key={r.label}>• <b>{r.label}</b> · {r.detail}</li>)}
          </ul>
          <p className="mt-2 text-xs text-neutral-500">자동 분석 결과이며 실제 사기 여부를 확정하지 않습니다. 선입금과 외부 메신저 거래는 피하고 직거래 또는 안전결제를 이용하세요.</p>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          {p.images.length ? p.images.map((src, i) => (
            <div key={src} className="relative overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={p.title} className="w-full bg-white object-cover" />
              {i === 0 && <StatusStamp status={p.status} big />}
            </div>
          )) : <div className="flex aspect-square items-center justify-center rounded-xl bg-neutral-200 text-neutral-500">사진 없음</div>}
        </div>

        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl bg-white p-6 shadow-sm">
            <p className="text-sm text-neutral-500">{p.category} · {CONDITIONS[p.condition]} · {p.region || "지역 미입력"} · {STATUS_LABEL[p.status]}</p>
            <h1 className="text-2xl font-bold">{p.title}</h1>
            <p className="text-3xl font-extrabold text-brand">{formatPrice(p.price)}</p>
            <p className="text-sm text-neutral-500">판매자 <Link href={`/seller/?id=${p.seller_id}`} className="font-semibold text-neutral-800 hover:underline">{seller?.nickname}</Link> · 가입 {seller?.joined_days_ago}일차{risk && risk.score >= DANGER_SCORE ? ` · ${TRUST_UNKNOWN}` : seller && seller.trust > 0 ? ` · 매너 ${seller.trust.toFixed(1)}` : ""} · <Link href={`/seller/?id=${p.seller_id}`} className="text-brand underline">판매자 정보·이전 판매 내역</Link></p>
            <p className="whitespace-pre-line leading-relaxed">{p.description || "설명이 없습니다."}</p>
          </div>

          {!isMine(p) && <BuyChatButtons id={p.id} disabled={p.status === "sold"} />}

          {rec?.model && rec.mid > 0 && (
            <div className="space-y-2 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-orange-100">
              <p className="font-bold"><Icon name="bulb" className="mr-1.5 inline-block h-4 w-4 align-[-3px] text-brand" />AI 시세 판단</p>
              {verdict && <p className={`text-lg font-bold ${verdict[1]}`}>{verdict[0]}</p>}
              <p className="text-sm text-neutral-600">같은 상태 기준 추천가 {formatPrice(rec.low)} ~ {formatPrice(rec.high)} (중앙 {formatPrice(rec.mid)}) · 신뢰도 {rec.confidence}</p>
              <Link href={`/market?model=${rec.model.id}`} className="text-sm font-medium text-brand underline">{rec.model.name} 시세 그래프 보기</Link>
            </div>
          )}

          {isMine(p) && (
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <p className="mb-2 text-sm font-medium">내 상품 관리</p>
              <div className="flex gap-2">
                {Object.entries(STATUS_LABEL).map(([k, v]) => (
                  <form key={k} onSubmit={(e) => { e.preventDefault(); updateStatus(p.id, k); refresh(); }}>
                    <button className={`rounded-lg px-3 py-1.5 text-sm ring-1 ring-neutral-300 ${p.status === k ? "bg-neutral-900 text-white" : "bg-white"}`}>{v}</button>
                  </form>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section>
          <h2 className="mb-3 font-bold">같은 모델의 다른 상품</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {similar.map((s) => (
              <li key={s.id}>
                <Link href={`/product/?id=${s.id}`} className="block overflow-hidden rounded-xl bg-white ring-1 ring-neutral-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.images[0]} alt={s.title} className="aspect-square w-full object-cover" />
                  <div className="p-2"><p className="truncate text-sm">{s.title}</p><p className="text-sm font-bold">{formatPrice(s.price)}</p></div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
