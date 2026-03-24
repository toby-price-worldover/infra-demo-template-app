import type { NextConfig } from "next";

const config: NextConfig = {
  // Static export — outputs to `out/` which SST uploads to S3.
  // This means no SSR, no server actions, no Next.js server at runtime.
  // All data fetching happens client-side via the API Gateway URL.
  output: "export",

  // next/image optimisation requires a server; disable it for static export.
  images: { unoptimized: true },
};

export default config;
