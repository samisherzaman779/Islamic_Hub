import type { NextConfig } from "next";
import path from "node:path";

const rfg2dPath = path.join(process.cwd(), "node_modules", "react-force-graph-2d");

const nextConfig: NextConfig = {
  experimental: {
    // Smaller client chunks / faster first compile — helps avoid dev ChunkLoadError if the browser
    // requests a layout chunk before the initial compile has finished.
    optimizePackageImports: ["lucide-react"],
  },
  // Same rfg2d alias as webpack() when using `next dev --turbopack`.
  turbopack: {
    resolveAlias: {
      rfg2d: rfg2dPath,
    },
  },
  transpilePackages: ["leaflet", "react-leaflet", "react-pdf"],
  webpack: (config, { dev }) => {
    config.resolve ??= {};
    config.resolve.alias ??= {};
    (config.resolve.alias as Record<string, string>)["rfg2d"] = rfg2dPath;
    // react-pdf / pdf.js — avoid optional canvas native binding in Next bundle
    (config.resolve.alias as Record<string, boolean | string>).canvas = false;
    // Slow first compile / cold dev server can exceed the chunk fetch window → ChunkLoadError on app/layout.js
    if (dev) {
      config.output = {
        ...(config.output ?? {}),
        // Default is 120s; large apps or first compile after `next dev` may need longer (ms).
        chunkLoadTimeout: 600000,
      };
      // Windows: sync/AV can make file events unreliable; polling reduces half-written .next/server chunks.
      if (process.platform === "win32") {
        config.watchOptions = {
          ...config.watchOptions,
          poll: 1500,
          aggregateTimeout: 600,
        };
      }
    }
    return config;
  },
};

export default nextConfig;
