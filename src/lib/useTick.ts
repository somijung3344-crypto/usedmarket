"use client";
import { useEffect, useState } from "react";
import { enableRuntime } from "./store";
import { stepBots } from "./auction";

/** 1초마다 리렌더(남은 시간 갱신), 4초마다 샘플 경매 입찰 시뮬레이션. */
export function useTick() {
  const [n, setN] = useState(0);
  useEffect(() => {
    enableRuntime();
    setN(1);
    const t = setInterval(() => setN((x) => { if (x % 4 === 0) stepBots(); return x + 1; }), 1000);
    return () => clearInterval(t);
  }, []);
  return n;
}
