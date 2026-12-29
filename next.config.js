/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  // TAKWIMU_DIST: only scripts/test-reviews.js --synthetic sets it, to build a throwaway copy with synthetic rejections.
  distDir: process.env.TAKWIMU_DIST || 'dist',
  images: { unoptimized: true },
  trailingSlash: true,
}
module.exports = nextConfig
