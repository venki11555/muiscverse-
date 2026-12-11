import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: [
    "192.168.0.5",
    "192.168.0.6",
    "192.168.0.5.nip.io",
    "192.168.0.6.nip.io",
    "192-168-0-5.sslip.io",
    "192-168-0-6.sslip.io",
    "lenovo.local",
    "LENOVO.local",
    "musicverse.local",
    "localhost",
    "127.0.0.1",
  ],
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
