"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getProduct, getSeller } from "@/lib/store";
import { formatPrice } from "@/lib/constants";
import { useRuntime } from "@/lib/useRuntime";
import { useQuery } from "@/lib/useQuery";

type Msg = { from: "me" | "seller"; text: string; at: string };
const REPLIES = ["안녕하세요! 네, 아직 판매 중이에요.", "네고는 조금 가능해요. 원하시는 가격 말씀해 주세요.", "직거래 가능합니다. 편하신 시간 알려 주세요.", "상태는 사진과 같아요. 궁금한 점 더 물어보세요."];

export default function ChatPage() {
  return <Suspense fallback={null}><Chat /></Suspense>;
}

function Chat() {
  useRuntime();
  const { id } = useQuery();
  const p = id ? getProduct(id) : null;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const key = `um:chat:${id}`;

  useEffect(() => { try { setMsgs(JSON.parse(sessionStorage.getItem(key) || "[]")); } catch {} }, [key]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs]);

  if (!p) return <p className="py-20 text-center text-neutral-500">상품을 찾을 수 없어요. <Link href="/" className="text-brand underline">홈으로</Link></p>;
  const seller = getSeller(p.seller_id);

  const save = (m: Msg[]) => { setMsgs(m); sessionStorage.setItem(key, JSON.stringify(m)); };
  function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const now = () => new Date().toTimeString().slice(0, 5);
    const next = [...msgs, { from: "me" as const, text: t, at: now() }];
    save(next); setText("");
    setTimeout(() => {
      const cur: Msg[] = JSON.parse(sessionStorage.getItem(key) || "[]");
      save([...cur, { from: "seller", text: REPLIES[cur.length % REPLIES.length], at: now() }]);
    }, 900);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <Link href={`/product/?id=${p.id}`} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-neutral-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.images[0] && <img src={p.images[0]} alt="" className="h-14 w-14 rounded-lg object-cover" />}
        <div className="min-w-0"><p className="truncate font-medium">{p.title}</p><p className="font-bold text-brand">{formatPrice(p.price)}</p></div>
      </Link>
      <div className="h-[55vh] space-y-2 overflow-y-auto rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-center text-xs text-neutral-400">{seller?.nickname}님과의 대화 (데모: 판매자 답장은 자동 응답이에요)</p>
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.from === "me" ? "bg-brand text-white" : "bg-neutral-100"}`}>
              {m.text}<span className="ml-2 text-[10px] opacity-60">{m.at}</span>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="메시지를 입력하세요" className="flex-1 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 outline-none focus:border-brand" />
        <button className="rounded-lg bg-brand px-5 font-semibold text-white">보내기</button>
      </form>
    </div>
  );
}
