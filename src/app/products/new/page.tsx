import { CATEGORIES, CONDITIONS } from "@/lib/constants";
import NewProductForm from "./NewProductForm";

export default function NewProductPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-2xl font-bold">상품 등록</h1>
      <p className="mb-6 text-sm text-neutral-500">제목을 입력하면 AI가 적정가와 위험 요소를 바로 알려 줘요.</p>
      <NewProductForm categories={[...CATEGORIES]} conditions={CONDITIONS} />
    </div>
  );
}
