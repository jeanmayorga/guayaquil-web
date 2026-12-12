/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fija la raíz del proyecto (evita el warning de "inferred workspace root").
  turbopack: {
    root: import.meta.dirname,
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
