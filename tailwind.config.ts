import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#ff6f0f", soft: "#fff2e8" },
      },
    },
  },
  plugins: [],
};
export default config;
