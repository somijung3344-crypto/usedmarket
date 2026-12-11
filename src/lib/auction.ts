"use client";
import { getSeed } from "./store";
import { withBase } from "./base";

export type Bid = { user: string; amount: number; at: number };
export type Auction = { id: string; title: string; desc: string; image: string; startPrice: number; endAt: number; seller: string; bids: Bid[]; bot: boolean };

const KEY = "um:auctions:v1";
const BOTS = ["반짝이", "중고왕", "도토리", "서울토끼", "하늘별", "모카빵", "초록숲"];
const H = 3600_000;

function seedAuctions(): Auction[] {
  const now = Date.now();
  const ps = getSeed().products;
  const pick = (id: string) => ps.find((p) => p.id === id) ?? ps[0];
  const defs: [string, string, number, number, number][] = [
    ["iphone14pro", "아이폰 14 프로 256GB 경매", 500000, 0.4, 3],
    ["macbookm1", "맥북 에어 M1 경매 (거의 새것)", 450000, 2.5, 2],
    ["a6000", "소니 알파 A6000 바디 경매", 200000, 5, 4],
    ["switch", "닌텐도 스위치 OLED 경매", 120000, 12, 1],
    ["sidiz", "시디즈 T50 의자 경매", 80000, 0.08, 2],
    ["airforce1", "나이키 에어포스 1 새상품 경매", 30000, 24, 0],
  ];
  return defs.map(([mid, title, start, hours, nb], i) => {
    const p = ps.find((x) => x.model_id === mid) ?? pick("p1");
    const bids: Bid[] = [];
    let amt = start;
    for (let k = 0; k < nb; k++) { amt += Math.max(1000, Math.round(amt * 0.05 / 1000) * 1000); bids.push({ user: BOTS[(i + k) % BOTS.length], amount: amt, at: now - (nb - k) * 7 * 60_000 }); }
    return { id: `a${i + 1}`, title, desc: "경매 전용 데모 상품입니다. 입찰 후 낙찰되면 판매자와 거래 일정을 정해요.", image: p.images[0], startPrice: start, endAt: now + hours * H, seller: BOTS[(i + 3) % BOTS.length], bids, bot: true };
  });
}

export function load(): Auction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const s = seedAuctions();
  sessionStorage.setItem(KEY, JSON.stringify(s));
  return s;
}
const save = (a: Auction[]) => sessionStorage.setItem(KEY, JSON.stringify(a));

export const currentPrice = (a: Auction) => (a.bids.length ? a.bids[a.bids.length - 1].amount : a.startPrice);
export const increment = (a: Auction) => Math.max(1000, Math.round((currentPrice(a) * 0.05) / 1000) * 1000);
export const minBid = (a: Auction) => (a.bids.length ? currentPrice(a) + increment(a) : a.startPrice);
export const isEnded = (a: Auction) => Date.now() >= a.endAt;
export const imgSrc = (s: string) => (s.startsWith("data:") ? s : withBase(s));

export function placeBid(id: string, user: string, amount: number): string | null {
  const all = load();
  const a = all.find((x) => x.id === id);
  if (!a) return "경매를 찾을 수 없어요.";
  if (isEnded(a)) return "이미 종료된 경매예요.";
  if (a.seller === user) return "내 경매에는 입찰할 수 없어요.";
  if (amount < minBid(a)) return `최소 ${minBid(a).toLocaleString("ko-KR")}원 이상 입찰해 주세요.`;
  a.bids.push({ user, amount, at: Date.now() });
  if (a.endAt - Date.now() < 60_000) a.endAt += 60_000; // 종료 직전 입찰 시 1분 연장
  save(all);
  return null;
}

export function createAuction(p: { title: string; desc: string; image: string; startPrice: number; minutes: number }): Auction {
  const all = load();
  const a: Auction = { id: "u" + Date.now().toString(36), title: p.title, desc: p.desc, image: p.image, startPrice: p.startPrice, endAt: Date.now() + p.minutes * 60_000, seller: "나", bids: [], bot: false };
  save([a, ...all]);
  return a;
}

/** 데모용: 진행 중인 샘플 경매에 다른 사용자가 가끔 입찰하는 것처럼 보이게 합니다. */
export function stepBots() {
  const all = load();
  let changed = false;
  for (const a of all) {
    if (!a.bot || isEnded(a) || Math.random() > 0.2) continue;
    const user = BOTS[Math.floor(Math.random() * BOTS.length)];
    if (user === a.seller || a.bids[a.bids.length - 1]?.user === user) continue;
    a.bids.push({ user, amount: minBid(a), at: Date.now() });
    changed = true;
  }
  if (changed) save(all);
}

export function fmtLeft(ms: number) {
  if (ms <= 0) return "종료";
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분 ${sec}초` : `${m}분 ${sec}초`;
}
