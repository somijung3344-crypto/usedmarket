"use client";
import Link from "next/link";
import { useUser } from "@/lib/auth";

const pill = "rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700";

export function AuthNav() {
  const { ready, user } = useUser();
  if (!ready) return null;
  return user ? (
    <>
      <Link href="/mypage/listings" className={pill}>📦 내 글</Link>
      <Link href="/mypage" className={pill}>👤 {user.nickname}</Link>
    </>
  ) : <Link href="/login" className={pill}>로그인</Link>;
}
