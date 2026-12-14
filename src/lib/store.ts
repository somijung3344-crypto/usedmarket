import type { Product, Seed, Seller, SoldRecord } from "./types";
import { withBase } from "./base";
import { addOrder, currentUser } from "./auth";
import { supabase } from "./supabase";
import seedJson from "../../data/seed.json";

// 상품 저장소: 기본 데모 상품(seed.json, 읽기 전용) + Supabase 에 등록된 실제 게시글(cloud).
// 화면 코드는 동기 함수를 그대로 쓰도록, Supabase 게시글은 loadCloud() 로 메모리에 받아 둡니다.
const seed = seedJson as unknown as Seed;
const BUCKET = "product-images";
let enabled = false; // 하이드레이션 이후에만 true (서버/클라이언트 첫 렌더를 같게 유지)
let cloud: Product[] = [];
const cloudSellers = new Map<string, Seller>();
let loadedAt = 0;

export function enableRuntime() { enabled = true; }
export function getSeed() { return seed; }

export async function loadCloud(force = false) {
  if (!force && Date.now() - loadedAt < 3000) return;
  loadedAt = Date.now();
  const { data: rows } = await supabase.from("products").select("*").order("created_at", { ascending: false }).limit(300);
  if (!rows) return;
  const ids = rows.map((r) => r.id);
  const sellerIds = [...new Set(rows.map((r) => r.seller_id))];
  const [imgs, profs] = await Promise.all([
    ids.length ? supabase.from("product_images").select("product_id,path,position").in("product_id", ids).order("position") : Promise.resolve({ data: [] as { product_id: string; path: string }[] }),
    sellerIds.length ? supabase.from("profiles").select("id,nickname,created_at").in("id", sellerIds) : Promise.resolve({ data: [] as { id: string; nickname: string; created_at: string }[] }),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  cloudSellers.clear();
  for (const s of profs.data ?? []) {
    cloudSellers.set(s.id, {
      id: s.id, nickname: s.nickname, trust: 0,
      joined_days_ago: Math.max(0, Math.floor((Date.now() - new Date(s.created_at).getTime()) / 86400000)),
      listings_today: rows.filter((r) => r.seller_id === s.id && String(r.created_at).startsWith(today)).length,
    });
  }
  cloud = rows.map((r) => ({
    id: r.id, model_id: r.model_id ?? null, title: r.title, category: r.category, price: r.price, condition: r.condition,
    region: r.region, status: r.status, description: r.description, created_at: String(r.created_at).slice(0, 19), seller_id: r.seller_id,
    images: (imgs.data ?? []).filter((i) => i.product_id === r.id).map((i) => supabase.storage.from(BUCKET).getPublicUrl(i.path).data.publicUrl),
  }));
}

// 결제로 판매완료 처리된 기본(seed) 상품 id (이 탭에서만 유지)
const SOLD_KEY = "usedmarket-sold";
function readSold(): string[] {
  if (!enabled || typeof window === "undefined") return [];
  try { return JSON.parse(sessionStorage.getItem(SOLD_KEY) || "[]"); } catch { return []; }
}

export function allProducts(): Product[] {
  const sold = readSold();
  return [...(enabled ? cloud : []), ...seed.products]
    .map((p) => (sold.includes(p.id) ? { ...p, status: "sold" } : p))
    .map((p) => ({ ...p, images: p.images.map((i) => withBase(i)) }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export function getProduct(id: string) { return allProducts().find((p) => p.id === id) ?? null; }
export function getSeller(id: string): Seller | null { return seed.sellers.find((s) => s.id === id) ?? cloudSellers.get(id) ?? null; }
/** 판매자 정보 화면용: 지금 판매 중인 상품 + 예전에 판매 완료한 내역(최신순). */
export function getSellerActivity(sellerId: string): { active: Product[]; sold: SoldRecord[] } {
  const mine = allProducts().filter((p) => p.seller_id === sellerId);
  const active = mine.filter((p) => p.status !== "sold");
  const fromPosts: SoldRecord[] = mine.filter((p) => p.status === "sold").map((p) => ({
    id: p.id, seller_id: sellerId, model_id: p.model_id, title: p.title, category: p.category, price: p.price,
    condition: p.condition, sold_at: p.created_at.slice(0, 10), product_id: p.id, image: p.images[0],
  }));
  const past = (seed.sold_history ?? []).filter((h) => h.seller_id === sellerId);
  return { active, sold: [...fromPosts, ...past].sort((a, b) => b.sold_at.localeCompare(a.sold_at)) };
}
export function getModel(id: string | null | undefined) { return seed.models.find((m) => m.id === id) ?? null; }

export const isMine = (p: { seller_id: string }) => { const u = currentUser(); return !!u && p.seller_id === u.id; };
/** 현재 로그인한 사용자를 판매자 정보 형태로 (위험 점검용). */
export function getMe(): Seller | null {
  const u = currentUser();
  return u ? cloudSellers.get(u.id) ?? { id: u.id, nickname: u.nickname, joined_days_ago: 0, listings_today: myListingsToday(), trust: 0 } : null;
}
export function myProducts(): Product[] {
  const u = currentUser();
  return u && enabled ? cloud.filter((p) => p.seller_id === u.id) : [];
}
export function myListingsToday() {
  const today = new Date().toISOString().slice(0, 10);
  return myProducts().filter((p) => p.created_at.startsWith(today)).length;
}

/** 게시글 등록: 사진을 Storage 에 올리고 products / product_images 에 저장. 실패하면 Error. */
export async function addProduct(p: Omit<Product, "id" | "created_at" | "seller_id" | "images">, blobs: Blob[]): Promise<Product> {
  const u = currentUser();
  if (!u) throw new Error("로그인이 필요해요.");
  const id = crypto.randomUUID();
  const paths: string[] = [];
  for (const b of blobs) {
    const path = `${u.id}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, b, { contentType: "image/jpeg" });
    if (error) throw new Error("사진 업로드 실패: " + error.message);
    paths.push(path);
  }
  const { error } = await supabase.from("products").insert({
    id, seller_id: u.id, title: p.title, description: p.description, category: p.category, price: p.price,
    condition: p.condition, region: p.region, status: "available", model_id: p.model_id,
  });
  if (error) throw new Error("등록 실패: " + error.message);
  if (paths.length) await supabase.from("product_images").insert(paths.map((path, position) => ({ product_id: id, path, position })));
  await loadCloud(true);
  return getProduct(id)!;
}

/** 내 게시글의 상태 변경 (판매중/예약중/판매완료). */
export function updateStatus(id: string, status: string) { return updateProduct(id, { status }); }
export function updateProduct(id: string, patch: Partial<Pick<Product, "title" | "price" | "description" | "status">>) {
  const i = cloud.findIndex((p) => p.id === id);
  if (i < 0) return false;
  cloud[i] = { ...cloud[i], ...patch };
  supabase.from("products").update(patch).eq("id", id).then(() => {});
  if (patch.status === "sold") addOrder({ role: "sell", productId: id, title: cloud[i].title, price: cloud[i].price });
  return true;
}
export async function deleteProduct(id: string) {
  const gone = cloud.find((p) => p.id === id);
  cloud = cloud.filter((p) => p.id !== id);
  const { data } = await supabase.from("product_images").select("path").eq("product_id", id);
  await supabase.from("product_images").delete().eq("product_id", id);
  await supabase.from("products").delete().eq("id", id);
  if (data?.length) await supabase.storage.from(BUCKET).remove(data.map((d) => d.path));
  return !!gone;
}

/** 결제 완료 시 호출: 게시글이면 DB 에서 '판매완료'로(판매자 거래 기록 포함), 기본 상품이면 이 탭에서만 표시. */
export function markSold(id: string) {
  const i = cloud.findIndex((p) => p.id === id);
  if (i >= 0) {
    cloud[i] = { ...cloud[i], status: "sold" };
    supabase.rpc("mark_product_sold", { pid: id }).then(() => {});
    return;
  }
  sessionStorage.setItem(SOLD_KEY, JSON.stringify([...new Set([...readSold(), id])]));
}
