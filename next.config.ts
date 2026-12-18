import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "sharp"],
  outputFileTracingIncludes: {
    "/*": ["./supabase/**/*.sql", "./lib/local-auth.sql"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? [
          {
            protocol: "https",
            hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,
            pathname: "/storage/v1/object/public/product-images/**",
          },
        ]
      : [],
  },
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: "greenimicrogreens-admin.vercel.app" }],
        destination: "https://greenimicrogreens.vercel.app/admin",
        permanent: false,
      },
      {
        source: "/admin/:path*",
        has: [{ type: "host", value: "greenimicrogreens-admin.vercel.app" }],
        destination: "https://greenimicrogreens.vercel.app/admin/:path*",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self' https://fstack-portfolio.vercel.app http://localhost:3005 http://localhost:4000; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ];
  },
};
export default config;
