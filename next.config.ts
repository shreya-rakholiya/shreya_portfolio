import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    devIndicators: false,
  transpilePackages: [
    "three",
    "@react-three/fiber",
    "@react-three/drei",
    "@pixiv/three-vrm",
  ],
};

export default nextConfig;
