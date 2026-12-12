const pagesBasePath = process.env.PAGES_BASE_PATH;
const basePath = pagesBasePath ?? "";

export default {
  basePath,
  ...(pagesBasePath !== undefined && {
    output: "export",
    images: { unoptimized: true },
  }),
  pageExtensions: ["tsx", "ts", "jsx", "js", ...(pagesBasePath === undefined ? ["cms.jsx", "cms.js"] : [])],
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_STATIC_SITE: String(pagesBasePath !== undefined),
  },
  ...(pagesBasePath === undefined && {
    async headers() {
      return [{
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'" },
        ],
      }];
    },
  }),
};
