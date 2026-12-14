import { getSeed, getSeller, allProducts } from "./store";
import { recommend } from "./pricing";

export type RiskInput = {
  title: string; description: string; price: number; category: string; condition: string;
  seller?: { joined_days_ago: number; listings_today: number } | null;
  imageCount?: number;
};
export type RiskResult = {
  score: number; // 0~100
  level: "낮음" | "주의" | "높음";
  reasons: { label: string; points: number; detail: string }[];
  marketMid: number | null;
};

const EXTERNAL = /(카톡|카카오톡|카카오\s?id|오픈\s?채팅|텔레그램|라인\s?id|위챗|문자\s?(로|주세요)|연락\s?주세요.*(id|아이디))/i;
const PHONE = /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/;
const PREPAY = /(선입금|먼저\s?입금|입금\s?(먼저|후\s?(발송|택배|배송))|계좌\s?(이체|로)\s?(만|먼저)|안전\s?결제\s?(말고|불가|안)|직거래\s?불가|택배\s?만)/;
const PRESSURE = /(급처|급하게|급전|해외\s?(출장|나가|이민)|군대|입대|오늘\s?만|선착순)/;
const FAKE = /(정품\s?100|100%\s?정품|정품\s?보장|미개봉\s?새제품.*(반값|헐값))/;
const ACCOUNT = /\d{2,4}-\d{2,6}-\d{4,8}/;

/** 규칙 기반 위험도 분석. 점수는 '주의' 신호의 합이며 사기를 확정하지 않습니다. */
export function assessRisk(input: RiskInput): RiskResult {
  const reasons: RiskResult["reasons"] = [];
  const text = `${input.title}\n${input.description}`;
  const add = (label: string, points: number, detail: string) => reasons.push({ label, points, detail });

  // 1) 시세 대비 가격
  const rec = recommend(input.title, input.category, input.condition);
  const marketMid = rec.mid || null;
  if (rec.mid && rec.confidence !== "낮음" && input.price > 0) {
    const ratio = input.price / rec.mid;
    if (ratio < 0.55) add("시세보다 매우 저렴", 35, `비슷한 상품 시세(${rec.mid.toLocaleString()}원)의 ${Math.round(ratio * 100)}% 수준이에요.`);
    else if (ratio < 0.7) add("시세보다 저렴", 15, `시세(${rec.mid.toLocaleString()}원)의 ${Math.round(ratio * 100)}% 수준이에요.`);
  }
  // 2) 문구 분석
  if (EXTERNAL.test(text) || PHONE.test(text)) add("외부 연락 유도", 15, "카카오톡·오픈채팅·전화번호 등 앱 밖 연락을 유도하는 문구가 있어요.");
  if (PREPAY.test(text)) add("선입금·직거래 회피", 25, "먼저 입금을 요구하거나 직거래·안전결제를 피하는 문구가 있어요.");
  if (PRESSURE.test(text)) add("급박함 강조", 10, "'급처', '해외 출장' 등 서두르게 하는 표현이 있어요.");
  if (FAKE.test(text)) add("과도한 정품 강조", 5, "'정품 100%' 같은 보증 문구가 반복돼요.");
  // 3) 신고 이력
  const bl = getSeed().blacklist;
  const acc = text.match(ACCOUNT)?.[0];
  const phone = text.match(PHONE)?.[0];
  if ((acc && bl.accounts.includes(acc)) || (phone && bl.phones.includes(phone)))
    add("신고된 계좌/전화번호", 40, "이전에 신고된 계좌번호 또는 전화번호가 포함돼 있어요.");
  if (bl.keywords_ids.some((k) => text.toLowerCase().includes(`id: ${k}`) || text.toLowerCase().includes(`id:${k}`)))
    add("신고된 연락처 패턴", 20, "신고 이력이 있는 연락 ID와 비슷한 패턴이에요.");
  // 4) 판매자 패턴
  const s = input.seller;
  if (s) {
    if (s.joined_days_ago <= 7 && input.price >= 300000) add("신규 계정의 고가품", 15, `가입 ${s.joined_days_ago}일차 계정이 고가품을 올렸어요.`);
    if (s.listings_today >= 5) add("짧은 시간에 다량 등록", 10, `오늘 ${s.listings_today}개의 상품을 등록했어요.`);
  }
  if (input.imageCount === 0) add("사진 없음", 5, "상품 사진이 없어 상태를 확인할 수 없어요.");

  const score = Math.min(100, reasons.reduce((a, r) => a + r.points, 0));
  return { score, level: score >= 50 ? "높음" : score >= 25 ? "주의" : "낮음", reasons, marketMid };
}

/** 누가 봐도 위험한 글(점수 90 이상)의 기준. 애매한 '주의' 단계는 포함하지 않습니다. */
export const DANGER_SCORE = 90;
export const TRUST_UNKNOWN = "신뢰도 알 수 없음";
/** 판매자가 올린 글 중 확실히 위험한 글이 하나라도 있으면 그 판매자의 신뢰도는 알 수 없음으로 표시합니다. */
export function sellerTrustUnknown(sellerId: string): boolean {
  return allProducts().some((p) => p.seller_id === sellerId && p.status !== "sold" && (riskForProduct(p.id)?.score ?? 0) >= DANGER_SCORE);
}

export function riskForProduct(id: string): RiskResult | null {
  const p = allProducts().find((x) => x.id === id);
  if (!p) return null;
  const seller = getSeller(p.seller_id);
  return assessRisk({ title: p.title, description: p.description, price: p.price, category: p.category, condition: p.condition,
    seller: seller, imageCount: p.images.length });
}
