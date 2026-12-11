"use client";
import { useEffect, useState } from "react";

// 데모용 로그인: 이 브라우저(localStorage)에만 저장됩니다. Supabase Auth 연결 시 이 파일만 교체하면 됩니다.
export type User = { email: string; nickname: string };
export type Account = { id: string; bank: string; number: string; holder: string };
export type Place = { id: string; label: string; value: string };           // 지역: 집/회사 + 주소
export type Store = { id: string; label: string; brand: string; branch: string }; // 편의점
export type Profile = { accounts: Account[]; regions: Place[]; stores: Store[] };
export type Order = { id: string; role: "buy" | "sell"; productId: string; title: string; price: number; at: number };

const U = "um:users", S = "um:session";
const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || "") as T; } catch { return d; } };
const write = (k: string, v: unknown) => { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new Event("um-auth")); };

export function currentUser(): User | null {
  if (typeof window === "undefined") return null;
  const email = localStorage.getItem(S);
  return email ? read<(User & { password: string })[]>(U, []).find((u) => u.email === email) ?? null : null;
}
export function signup(email: string, password: string, nickname: string): string | null {
  email = email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return "이메일 형식이 올바르지 않아요.";
  if (password.length < 6) return "비밀번호는 6자 이상이어야 해요.";
  if (nickname.trim().length < 2) return "닉네임은 2자 이상 입력해 주세요.";
  const users = read<(User & { password: string })[]>(U, []);
  if (users.some((u) => u.email === email)) return "이미 가입된 이메일이에요.";
  write(U, [...users, { email, password, nickname: nickname.trim() }]);
  localStorage.setItem(S, email); window.dispatchEvent(new Event("um-auth"));
  return null;
}
export function login(email: string, password: string): string | null {
  email = email.trim().toLowerCase();
  const u = read<(User & { password: string })[]>(U, []).find((x) => x.email === email && x.password === password);
  if (!u) return "이메일 또는 비밀번호가 올바르지 않아요.";
  localStorage.setItem(S, email); window.dispatchEvent(new Event("um-auth"));
  return null;
}
export function logout() { localStorage.removeItem(S); window.dispatchEvent(new Event("um-auth")); }

export function useUser() {
  const [state, setState] = useState<{ ready: boolean; user: User | null }>({ ready: false, user: null });
  useEffect(() => {
    const f = () => setState({ ready: true, user: currentUser() });
    f(); window.addEventListener("um-auth", f);
    return () => window.removeEventListener("um-auth", f);
  }, []);
  return state;
}

export const getProfile = (email: string): Profile => read<Profile>(`um:profile:${email}`, { accounts: [], regions: [], stores: [] });
export const saveProfile = (email: string, p: Profile) => write(`um:profile:${email}`, p);
export const getOrders = (email: string) => read<Order[]>(`um:orders:${email}`, []);
/** 로그인 상태일 때만 구매/판매 내역을 기록합니다. */
export function addOrder(o: Omit<Order, "id" | "at">) {
  const u = currentUser();
  if (!u) return;
  const list = getOrders(u.email);
  if (list.some((x) => x.role === o.role && x.productId === o.productId)) return;
  write(`um:orders:${u.email}`, [{ ...o, id: Math.random().toString(36).slice(2, 9), at: Date.now() }, ...list]);
}
export const uid = () => Math.random().toString(36).slice(2, 9);
