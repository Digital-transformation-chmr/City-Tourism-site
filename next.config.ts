import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: [
    "192.168.88.48",
    "192.168.32.1",
    "172.28.128.1",
    "192.168.1.194"
  ],
  reactCompiler: true,
};

export default nextConfig;
