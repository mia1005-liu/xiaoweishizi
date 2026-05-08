import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: ["preview-chat-42e1a8b2-87b1-4a69-a17c-638d316da32b.space-z.ai"],
};

export default nextConfig;
