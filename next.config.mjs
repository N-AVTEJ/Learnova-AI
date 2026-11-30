/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const rawBackend =
      process.env.API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://127.0.0.1:8000";
    const backendUrl = rawBackend
      .replace("://localhost:", "://127.0.0.1:")
      .replace(/\/$/, "");
    return [
      {
        source: "/api/backend/:path*",
        destination: `${backendUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
