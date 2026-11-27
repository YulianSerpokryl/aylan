import type { NextConfig } from "next";

// Сборка для GitHub Pages (статический сайт): включается переменной GITHUB_PAGES=true.
// Серверные API (ИИ) на Pages не работают — сайт сам переключается на алгоритм AYLAN.
const isPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = isPages
  ? {
      output: "export",
      basePath: "/aylan",
      trailingSlash: true,
      images: { unoptimized: true },
    }
  : {};

export default nextConfig;
