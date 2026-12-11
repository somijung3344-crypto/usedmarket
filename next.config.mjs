import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export", // GitHub Pages용 정적 사이트
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  webpack(config) {
    config.resolve.alias = { ...config.resolve.alias, "@": path.resolve("src") };
    return config;
  },
};
export default nextConfig;
