import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  // make sure the JSON data ships with the serverless functions on Vercel
  outputFileTracingIncludes: { "/**": ["./data/**"] },
};
export default config;
