import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@opengame/db", "@opengame/shared", "@opengame/storage"],
};

export default nextConfig;
