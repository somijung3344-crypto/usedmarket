"use client";
import Link from "next/link";
import { useUser } from "@/lib/auth";

export function AuthNav() {
  const { ready, user } = useUser();
  if (!ready) return null;
  return user
    ? <Link href="/mypage" className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700">👤 {user.nickname}</Link>
    : <Link href="/login" className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700">로그인</Link>;
}
