export const CATEGORIES = [
  "디지털/가전",
  "가구/인테리어",
  "의류",
  "잡화",
  "스포츠/레저",
  "도서/취미",
  "기타",
] as const;

export const CONDITIONS: Record<string, string> = {
  new: "새상품",
  like_new: "거의 새것",
  used: "사용감 있음",
  worn: "많이 사용함",
};

export const STATUS_LABEL: Record<string, string> = {
  available: "판매중",
  reserved: "예약중",
  sold: "거래완료",
};

export function formatPrice(n: number) {
  return n.toLocaleString("ko-KR") + "원";
}
