import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  experimental: {
    workerThreads: false,
    cpus: 1,
  },
  async rewrites() {
    return {
      fallback: [
        {
          source: "/uploads/previews/:path*",
          destination: "/api/media/previews/:path*",
        },
      ],
    };
  },
};

export default nextConfig;
