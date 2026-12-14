"use client";
import { useEffect, useState } from "react";
import { enableRuntime, loadCloud } from "./store";

/** 마운트 후 Supabase 게시글을 받아 와 리렌더합니다. 반환 함수로 수동 갱신도 가능. */
export function useRuntime() {
  const [, setTick] = useState(0);
  useEffect(() => {
    enableRuntime();
    setTick((t) => t + 1);
    loadCloud().then(() => setTick((t) => t + 1));
  }, []);
  return () => setTick((t) => t + 1);
}
