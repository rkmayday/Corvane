import type { NextConfig } from "next";

/**
 * STATIC_EXPORT=1 builds the shareable copy for GitHub Pages (scripts/deploy-pages.sh): plain files served from
 * https://rkmayday.github.io/Corvane/, so everything lives under /Corvane. Normal dev and builds are unaffected.
 */
const pages = process.env.STATIC_EXPORT === "1";
const base = pages ? "/Corvane" : "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  ...(pages ? { output: "export" as const, basePath: base, images: { unoptimized: true } } : {}),
  env: { NEXT_PUBLIC_BASE_PATH: base, NEXT_PUBLIC_STATIC_EXPORT: pages ? "1" : "" },
};

export default nextConfig;
