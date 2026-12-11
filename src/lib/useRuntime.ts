"use client";
import { useEffect, useState } from "react";
import { enableRuntime } from "./store";

/** 마운트 후 sessionStorage 데이터를 반영하고 리렌더합니다. 반환 함수로 수동 갱신도 가능. */
export function useRuntime() {
  const [, setTick] = useState(0);
  useEffect(() => { enableRuntime(); setTick((t) => t + 1); }, []);
  return () => setTick((t) => t + 1);
}
