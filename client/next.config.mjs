/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true, // Disable image optimization for Docker compatibility
  },
  async rewrites() {
    // Proxy /uploads requests to the server container
    // Use Docker service name for server-side rewrites (not localhost)
    return [
      {
        source: "/uploads/:path*",
        destination: "http://server:4000/uploads/:path*",
      },
    ];
  },
};

export default nextConfig;
