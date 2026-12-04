import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  const isDevelopment = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    cacheComponents: true,
    partialPrefetching: true,

    turbopack: {
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },

    ...(isDevelopment
        ? {
          async rewrites() {
            return [
              {
                source: "/api/:path*",
                destination: "http://localhost:8080/api/:path*",
              },
            ];
          },
        }
        : {
          output: "export",
          trailingSlash: true,
        }),
  };
}