/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: { unoptimized: true },
  experimental: { optimizeFonts: false },
  // The NOM Explorer lives on 24dejulio.com; old links to /nom land there.
  async redirects() {
    return [{ source: "/nom", destination: "https://24dejulio.com/noms", permanent: false }]
  },
}
module.exports = nextConfig
