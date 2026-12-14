"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

// Supabase Auth + DB(user_settings, orders). 화면 코드는 동기 함수(getProfile 등)를 그대로 쓰도록
// localStorage 에 캐시를 두고, 로그인 시 DB 에서 받아 채우고, 저장 시 DB 에 반영합니다.
export type User = { id: string; email: string; nickname: string };
export type Account = { id: string; bank: string; number: string; holder: string };
export type Place = { id: string; label: string; value: string };
export type Store = { id: string; label: string; brand: string; branch: string };
export type Profile = { accounts: Account[]; regions: Place[]; stores: Store[]; contact?: { name: string; phone: string } };
export type Order = { id: string; role: "buy" | "sell"; productId: string; title: string; price: number; at: number };

const S = "um:user";
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || "") as T; } catch { return d; } };
const notify = () => window.dispatchEvent(new Event("um-auth"));
const write = (k: string, v: unknown) => { localStorage.setItem(k, JSON.stringify(v)); notify(); };
const korErr = (m: string) =>
  /already registered|already been registered/i.test(m) ? "이미 가입된 이메일이에요."
  : /invalid login/i.test(m) ? "이메일 또는 비밀번호가 올바르지 않아요."
  : /password/i.test(m) ? "비밀번호는 6자 이상이어야 해요."
  : /rate limit/i.test(m) ? "요청이 너무 많아요. 잠시 후 다시 시도해 주세요."
  : "오류가 발생했어요: " + m;

export const currentUser = (): User | null => (typeof window === "undefined" ? null : read<User | null>(S, null));

async function sync(id: string, email: string, nickname: string) {
  localStorage.setItem(S, JSON.stringify({ id, email, nickname }));
  const [s, o] = await Promise.all([
    supabase.from("user_settings").select("accounts,regions,stores,contact").eq("user_id", id).maybeSingle(),
    supabase.from("orders").select("id,role,product_id,title,price,created_at").eq("user_id", id).order("created_at", { ascending: false }),
  ]);
  if (s.data) localStorage.setItem(`um:profile:${email}`, JSON.stringify(s.data));
  if (o.data) localStorage.setItem(`um:orders:${email}`, JSON.stringify(o.data.map((r) => ({ id: r.id, role: r.role, productId: r.product_id, title: r.title, price: r.price, at: new Date(r.created_at).getTime() }))));
  notify();
}

export async function signup(email: string, password: string, nickname: string): Promise<string | null> {
  email = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return "이메일 형식이 올바르지 않아요.";
  if (password.length < 6) return "비밀번호는 6자 이상이어야 해요.";
  if (nickname.trim().length < 2) return "닉네임은 2자 이상 입력해 주세요.";
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { nickname: nickname.trim() } } });
  if (error) return korErr(error.message);
  if (!data.session || !data.user) return "가입은 되었어요. 이메일 인증 후 로그인해 주세요.";
  await sync(data.user.id, email, nickname.trim());
  return null;
}
export async function login(email: string, password: string): Promise<string | null> {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) return korErr(error.message);
  await sync(data.user.id, data.user.email!, data.user.user_metadata?.nickname || data.user.email!.split("@")[0]);
  return null;
}
export async function logout() {
  await supabase.auth.signOut();
  Object.keys(localStorage).filter((k) => k === S || k.startsWith("um:profile:") || k.startsWith("um:orders:")).forEach((k) => localStorage.removeItem(k));
  notify();
}

export function useUser() {
  const [state, setState] = useState<{ ready: boolean; user: User | null }>({ ready: false, user: null });
  useEffect(() => {
    const f = () => setState({ ready: true, user: currentUser() });
    window.addEventListener("um-auth", f);
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) sync(u.id, u.email!, u.user_metadata?.nickname || u.email!.split("@")[0]);
      else { localStorage.removeItem(S); f(); }
    });
    return () => window.removeEventListener("um-auth", f);
  }, []);
  return state;
}

export const getProfile = (email: string): Profile => read<Profile>(`um:profile:${email}`, { accounts: [], regions: [], stores: [] });
export function saveProfile(email: string, p: Profile) {
  write(`um:profile:${email}`, p);
  const u = currentUser();
  if (u) supabase.from("user_settings").upsert({ user_id: u.id, ...p, updated_at: new Date().toISOString() }).then(() => {});
}
export const getOrders = (email: string) => read<Order[]>(`um:orders:${email}`, []);
/** 로그인 상태일 때만 구매/판매 내역을 기록합니다. */
export function addOrder(o: Omit<Order, "id" | "at">) {
  const u = currentUser();
  if (!u) return;
  const list = getOrders(u.email);
  if (list.some((x) => x.role === o.role && x.productId === o.productId)) return;
  write(`um:orders:${u.email}`, [{ ...o, id: Math.random().toString(36).slice(2, 9), at: Date.now() }, ...list]);
  supabase.from("orders").upsert({ user_id: u.id, role: o.role, product_id: o.productId, title: o.title, price: o.price }, { onConflict: "user_id,role,product_id", ignoreDuplicates: true }).then(() => {});
}
export const uid = () => Math.random().toString(36).slice(2, 9);
