"use client";
import { useSearchParams } from "next/navigation";
export function useQuery(): Record<string, string | undefined> {
  const sp = useSearchParams();
  return Object.fromEntries(sp.entries());
}
