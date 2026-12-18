import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Genera .next/standalone para desplegar en el servidor con Docker (ver Dockerfile).
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      // Permite subir formularios grandes desde server actions.
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
