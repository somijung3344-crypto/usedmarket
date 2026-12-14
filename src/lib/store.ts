import type { Product, Seed } from "./types";
import { withBase } from "./base";
import { addOrder } from "./auth";
import seedJson from "../../data/seed.json";

// 정적 사이트용 저장소: 시드(읽기 전용) + 이 탭에서 등록한 상품(sessionStorage, 탭을 닫으면 사라짐).
// 나중에 Supabase로 바꿀 때는 이 파일의 함수만 교체하면 됩니다.
const seed = seedJson as unknown as Seed;
const KEY = "usedmarket-runtime";
let enabled = false; // 하이드레이션 이후에만 true (서버/클라이언트 첫 렌더를 같게 유지)

export function enableRuntime() { enabled = true; }
function readRuntime(): Product[] {
  if (!enabled || typeof window === "undefined") return [];
  try { return JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function writeRuntime(v: Product[]) { sessionStorage.setItem(KEY, JSON.stringify(v)); }

export function getSeed() { return seed; }

// 데모 결제로 판매완료 처리된 기본 상품 id (이 탭에서만 유지)
const SOLD_KEY = "usedmarket-sold";
function readSold(): string[] {
  if (!enabled || typeof window === "undefined") return [];
  try { return JSON.parse(sessionStorage.getItem(SOLD_KEY) || "[]"); } catch { return []; }
}
/** 결제 완료 시 호출: 내가 올린 상품이든 기본 상품이든 '판매완료'로 바꿉니다. */
export function markSold(id: string) {
  if (updateStatus(id, "sold")) return;
  sessionStorage.setItem(SOLD_KEY, JSON.stringify([...new Set([...readSold(), id])]));
}

export function allProducts(): Product[] {
  const sold = readSold();
  return [...readRuntime(), ...seed.products]
    .map((p) => (sold.includes(p.id) ? { ...p, status: "sold" } : p))
    .map((p) => ({ ...p, images: p.images.map((i) => (i.startsWith("data:") ? i : withBase(i))) }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export function getProduct(id: string) { return allProducts().find((p) => p.id === id) ?? null; }
export function getSeller(id: string) { return seed.sellers.find((s) => s.id === id) ?? null; }
export function getModel(id: string | null | undefined) { return seed.models.find((m) => m.id === id) ?? null; }
export function addProduct(p: Omit<Product, "id" | "created_at">): Product {
  const created: Product = { ...p, id: "u" + Date.now().toString(36), created_at: new Date().toISOString().slice(0, 19) };
  writeRuntime([created, ...readRuntime()]);
  return created;
}
export function updateStatus(id: string, status: string) {
  const rt = readRuntime();
  const i = rt.findIndex((p) => p.id === id);
  if (i < 0) return false;
  rt[i].status = status;
  if (status === "sold") addOrder({ role: "sell", productId: rt[i].id, title: rt[i].title, price: rt[i].price });
  writeRuntime(rt);
  return true;
}
export function myListingsToday() {
  const today = new Date().toISOString().slice(0, 10);
  return readRuntime().filter((p) => p.created_at.startsWith(today)).length;
}

// 내 게시글 관리 (데모: 이 탭에서 등록한 상품 = 내 상품). Supabase 연결 시 seller_id = 로그인 사용자 조건으로 교체.
export function myProducts(): Product[] {
  return readRuntime();
}
export function updateProduct(id: string, patch: Partial<Pick<Product, "title" | "price" | "description" | "status">>) {
  const rt = readRuntime();
  const i = rt.findIndex((p) => p.id === id);
  if (i < 0) return false;
  rt[i] = { ...rt[i], ...patch };
  if (patch.status === "sold") addOrder({ role: "sell", productId: id, title: rt[i].title, price: rt[i].price });
  writeRuntime(rt);
  return true;
}
export function deleteProduct(id: string) {
  writeRuntime(readRuntime().filter((p) => p.id !== id));
}
