# usedmarket

AI 중고거래 (Next.js 14 정적 사이트 + Tailwind + Recharts). 데모 데이터로 동작합니다.

## 실행
```bash
pip install pillow && python scripts/gen_seed.py   # 데모 데이터/이미지 생성 (최초 1회)
npm install
npm run dev      # http://localhost:3000
```

## GitHub Pages
`main`에 push하면 `.github/workflows/pages.yml`이 자동 빌드·배포합니다.
주소: https://somijung3344-crypto.github.io/usedmarket/

## 참고
- 상품 등록은 브라우저 탭에 임시 저장됩니다(탭을 닫으면 사라짐).
- 로드맵: Supabase 로그인 → 채팅/알림 → 신고/관리자 → Expo 앱 → 구글 로그인
