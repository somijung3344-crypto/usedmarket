"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { currentUser, useUser } from "./auth";

export type Wish = { id: string; title: string; price: number; at: number };
const key = (email: string) => `um:wish:${email}`;
const read = (email: string): Wish[] => { try { return JSON.parse(localStorage.getItem(key(email)) || "[]"); } catch { return []; } };
const notify = () => window.dispatchEvent(new Event("um-wish"));

export async function loadWish() {
  const u = currentUser();
  if (!u) return;
  const { data } = await supabase.from("wishlist").select("product_id,title,price,created_at").eq("user_id", u.id).order("created_at", { ascending: false });
  if (data) { localStorage.setItem(key(u.email), JSON.stringify(data.map((r) => ({ id: r.product_id, title: r.title, price: r.price, at: new Date(r.created_at).getTime() })))); notify(); }
}

/** 찜 토글. 로그인 상태가 아니면 null. */
export function toggleWish(p: { id: string; title: string; price: number }): boolean | null {
  const u = currentUser();
  if (!u) return null;
  const list = read(u.email);
  const liked = list.some((w) => w.id === p.id);
  localStorage.setItem(key(u.email), JSON.stringify(liked ? list.filter((w) => w.id !== p.id) : [{ ...p, at: Date.now() }, ...list]));
  notify();
  if (liked) supabase.from("wishlist").delete().eq("user_id", u.id).eq("product_id", p.id).then(() => {});
  else supabase.from("wishlist").upsert({ user_id: u.id, product_id: p.id, title: p.title, price: p.price }).then(() => {});
  return !liked;
}

export function useWish() {
  const { user } = useUser();
  const [list, setList] = useState<Wish[]>([]);
  const refresh = useCallback(() => setList(user ? read(user.email) : []), [user]);
  useEffect(() => {
    refresh();
    window.addEventListener("um-wish", refresh);
    if (user) loadWish();
    return () => window.removeEventListener("um-wish", refresh);
  }, [user, refresh]);
  return { user, list };
}
