import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/dashboard/learn/**": ["src/app/dashboard/learn/**/*.md"],
  },
};

export default nextConfig;
