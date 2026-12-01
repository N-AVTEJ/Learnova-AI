/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    const rawBackend = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!rawBackend && process.env.NODE_ENV === "production") {
      throw new Error(
        "API_URL must be set to the deployed Learnova API address before building for production."
      );
    }
    const backendUrl = (rawBackend || "http://127.0.0.1:8000")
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
