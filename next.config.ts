import type { NextConfig } from "next";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "**.public.blob.vercel-storage.com" }],
  },
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  poweredByHeader: false,
};

export default withPayload(nextConfig);
