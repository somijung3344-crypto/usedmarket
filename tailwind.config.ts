import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#1e3a8a", soft: "#e8eefc" },
        // 메인 배너가 orange-* 클래스를 쓰므로 같은 이름을 파란 계열로 대체 (그라데이션 끝색 / 설명 글자색)
        orange: { 50: "#dbe6ff", 400: "#3b6fd4" },
      },
    },
  },
  plugins: [],
};
export default config;
