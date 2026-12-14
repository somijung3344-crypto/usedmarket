"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login, signup } from "@/lib/auth";

const cls = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 outline-none focus:border-brand";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [f, setF] = useState({ email: "", password: "", nickname: "" });
  const [err, setErr] = useState<string | null>(null);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    const r = mode === "login" ? await login(f.email, f.password) : await signup(f.email, f.password, f.nickname);
    setBusy(false);
    if (r) return setErr(r);
    router.push("/mypage");
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-sm">
      <div className="grid grid-cols-2 rounded-lg bg-neutral-100 p-1 text-sm font-medium">
        {(["login", "signup"] as const).map((m) => (
          <button type="button" key={m} onClick={() => { setMode(m); setErr(null); }} className={`rounded-md py-2 ${mode === m ? "bg-white shadow-sm" : "text-neutral-500"}`}>{m === "login" ? "로그인" : "회원가입"}</button>
        ))}
      </div>
      <div><label className="mb-1 block text-sm font-medium">이메일</label><input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} className={cls} /></div>
      {mode === "signup" && <div><label className="mb-1 block text-sm font-medium">닉네임</label><input value={f.nickname} onChange={(e) => set("nickname", e.target.value)} className={cls} /></div>}
      <div><label className="mb-1 block text-sm font-medium">비밀번호</label><input type="password" value={f.password} onChange={(e) => set("password", e.target.value)} className={cls} /></div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-brand py-3 font-semibold text-white disabled:opacity-60">{busy ? "처리 중..." : mode === "login" ? "로그인" : "가입하기"}</button>
      <p className="text-xs text-neutral-400">계정은 Supabase에 안전하게 저장돼요. 이메일 인증 없이 바로 가입돼요.</p>
    </form>
  );
}
