import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Separate build outputs so `next dev` (Turbopack) never reads stale prod artifacts.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // Slim standalone server for the Docker image (copied in the runner stage).
  output: "standalone",
  experimental: {
    optimizePackageImports: ["antd", "@ant-design/icons", "lucide-react"],
  },
};

export default nextConfig;
