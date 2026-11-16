import type { NextConfig } from "next";
import path from "path";

const BACKEND_URL = process.env.DIRF_BACKEND_URL || "http://localhost:5000";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  async rewrites() {
    return [
      {
        source: "/api/royalties/:path*",
        destination: `${BACKEND_URL}/api/royalties/:path*`,
      },
      {
        source: "/api/royalties",
        destination: `${BACKEND_URL}/api/royalties`,
      },
      {
        source: "/api/audit-log/:path*",
        destination: `${BACKEND_URL}/api/audit-log/:path*`,
      },
      {
        source: "/api/audit-log",
        destination: `${BACKEND_URL}/api/audit-log`,
      },
    ];
  },
};

export default nextConfig;
