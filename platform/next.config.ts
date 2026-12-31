import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  async rewrites() {
    return {
      beforeFiles: [
        // Official public editorial landing (platform/public/index.html)
        { source: "/", destination: "/index.html" },
      ],
    };
  },
};

export default nextConfig;
