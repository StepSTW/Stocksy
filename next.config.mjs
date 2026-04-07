/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ['jspdf', 'jspdf-autotable', 'xlsx', 'fflate'],
}

export default nextConfig
