/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [
    "playwright-core",
    "@sparticuz/chromium",
    "@resvg/resvg-js",
  ],
  outputFileTracingIncludes: {
    "/api/carteleras/*": ["./src/lib/weekly/fonts/*.ttf"],
    "/api/cine": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  // Fija la raíz del proyecto (evita el warning de "inferred workspace root").
  turbopack: {
    root: import.meta.dirname,
  },
  // Solo rutas antiguas con una ficha o un recurso equivalente comprobado.
  async redirects() {
    return [
      { source: "/events", destination: "/eventos", permanent: true },
      {
        source: "/negocios",
        has: [
          { type: "query", key: "patrocinar", value: "(?<slot>[a-z0-9_-]+)" },
        ],
        destination: "/publicidad?patrocinar=:slot",
        permanent: false,
      },
      {
        source: "/eventos/november-fest",
        destination: "/events/ts-november-fest-santana-garden-guayaquil-2026",
        permanent: true,
      },
      {
        source: "/eventos/la-reina-del-flow-daule",
        destination: "/events/ts-la-reina-del-flow-daule-2026",
        permanent: true,
      },
      { source: "/favicon.ico", destination: "/icon.svg", permanent: true },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "ticketing-uploads-1.ticketplus.global" },
      { protocol: "https", hostname: "cdn.buenplan.com.ec" },
      { protocol: "https", hostname: "dvjdrtibaoelj.cloudfront.net" },
      {
        protocol: "https",
        hostname: "i.imgur.com",
      },
      {
        protocol: "https",
        hostname: "d20zx9sjn15rrf.cloudfront.net",
      },
    ],
  },
};

export default nextConfig;
