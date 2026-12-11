export function RiskBadge({ level }: { level: "낮음" | "주의" | "높음" }) {
  if (level === "낮음") return null;
  const cls = level === "높음" ? "bg-red-600 text-white" : "bg-amber-400 text-neutral-900";
  return <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${cls}`}>{level === "높음" ? "위험 의심" : "주의"}</span>;
}
