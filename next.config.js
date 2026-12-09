/** @type {import('next').NextConfig} */
const nextConfig = { output: "standalone", images: { unoptimized: true }, experimental: { optimizeFonts: false } }
module.exports = nextConfig