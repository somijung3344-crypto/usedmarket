"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MarketSeries } from "@/lib/pricing";
import { CONDITIONS } from "@/lib/constants";

const won = (n: number) => n.toLocaleString("ko-KR") + "원";
const man = (n: number) => `${Math.round(n / 10000)}만`;

export default function MarketView({ series, conditionLabel }: { series: MarketSeries; conditionLabel: string }) {
  const { stats } = series;
  if (stats.count === 0) return <p className="py-16 text-center text-neutral-500">해당 조건의 거래 데이터가 없어요.</p>;
  const cards = [
    ["평균 거래가", won(stats.avg)],
    ["중앙값", won(stats.median)],
    ["최저 ~ 최고", `${man(stats.min)} ~ ${man(stats.max)}`],
    ["거래 건수", `${stats.count}건`],
    ["최근 30일 변동", stats.change30 === null ? "데이터 부족" : Math.abs(stats.change30) < 0.5 ? "보합 (변동 없음)" : `${stats.change30 > 0 ? "▲" : "▼"} ${Math.abs(stats.change30).toFixed(1)}%`],
  ];
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold">{series.model.name} <span className="text-sm font-normal text-neutral-500">· {conditionLabel}</span></h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {cards.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-neutral-100">
            <p className="text-xs text-neutral-500">{k}</p>
            <p className={`mt-1 text-lg font-bold ${k === "최근 30일 변동" && stats.change30 !== null ? (stats.change30 < 0 ? "text-blue-600" : "text-red-600") : ""}`}>{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-2">
          <h3 className="mb-1 font-bold">주간 평균 거래가 추이</h3>
          <p className="mb-3 text-xs text-neutral-400">{conditionLabel === "모든 상태" ? "상태 차이를 보정한 '거의 새것' 기준 가격" : `${conditionLabel} 상태 거래 기준`}</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series.weekly} margin={{ left: 0, right: 10, top: 5 }}>
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff6f0f" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#ff6f0f" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={man} tick={{ fontSize: 11 }} domain={["dataMin - 20000", "dataMax + 20000"]} width={48} />
                <Tooltip formatter={(v) => [won(Number(v)), "평균가"]} labelFormatter={(l) => `${l} 주`} />
                <Area type="monotone" dataKey="avg" stroke="#ff6f0f" strokeWidth={2.5} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-bold">가격대별 거래 분포</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series.histogram} margin={{ left: -15, right: 5, top: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="range" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${Number(v)}건`, "거래"]} labelFormatter={(l) => `${l}원대`} />
                <Bar dataKey="count" fill="#ff6f0f" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h3 className="mb-3 font-bold">최근 거래</h3>
        <table className="w-full text-sm">
          <thead className="text-left text-neutral-500"><tr><th className="py-1">거래일</th><th>상태</th><th className="text-right">가격</th></tr></thead>
          <tbody>
            {series.recent.map((r, i) => (
              <tr key={i} className="border-t"><td className="py-2">{r.date}</td><td>{CONDITIONS[r.condition]}</td><td className="text-right font-medium">{won(r.price)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
