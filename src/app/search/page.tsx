"use client";

import { useRuntime } from "@/lib/useRuntime";
import { allProducts } from "@/lib/store";
import ImageSearch from "./ImageSearch";

export default function SearchPage() {
  useRuntime();
  const items = allProducts()
    .filter((p) => p.status !== "sold" && p.images[0])
    .map((p) => ({ id: p.id, title: p.title, price: p.price, image: p.images[0], modelId: p.model_id }));
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">사진으로 비슷한 상품 찾기</h1>
        <p className="text-sm text-neutral-500">사진을 올리면 AI(CLIP)가 비슷하게 생긴 상품을 찾아요. 분석은 내 브라우저에서 이루어져 사진이 서버로 전송되지 않아요.</p>
      </div>
      <ImageSearch items={items} />
    </div>
  );
}
