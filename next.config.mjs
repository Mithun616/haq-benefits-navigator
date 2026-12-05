/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  experimental: {
    outputFileTracingIncludes: {
      '/api/**': ['./src/data/schemes-catalogue.json.gz', './src/data/catalogue-meta.json']
    }
  }
};

export default nextConfig;
