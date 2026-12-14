/** 사진 위에 도장처럼 크게 찍히는 상태 표시 (판매완료 / 예약중). 부모에 relative 필요. */
export function StatusStamp({ status, big }: { status: string; big?: boolean }) {
  if (status !== "sold" && status !== "reserved") return null;
  const sold = status === "sold";
  return (
    <div className={`pointer-events-none absolute inset-0 flex items-center justify-center ${sold ? "bg-black/40" : "bg-black/20"}`}>
      <span className={`-rotate-12 rounded-lg border-4 bg-white/85 px-3 py-1 font-black tracking-widest ${big ? "text-5xl border-[6px] px-6 py-2" : "text-xl sm:text-2xl"} ${sold ? "border-red-600 text-red-600" : "border-amber-500 text-amber-600"}`}>
        {sold ? "판매완료" : "예약중"}
      </span>
    </div>
  );
}
