/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Proxy API requests to the backend during development
  async rewrites() {
    return [
      {
        source: "/api/feed",
        destination: "http://localhost:4000/feed",
      },
      {
        source: "/api/feed/:path*",
        destination: "http://localhost:4000/feed/:path*",
      },
      {
        source: "/api/health",
        destination: "http://localhost:4000/health",
      },
    ];
  },
};

module.exports = nextConfig;
