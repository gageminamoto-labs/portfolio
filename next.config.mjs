import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // The tools page was retired. Temporary, in case it comes back.
    return [{ source: "/tools", destination: "/", permanent: false }]
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/index.md",
          destination: "/api/accept-md",
        },
        {
          source: "/:path*.md",
          destination: "/api/accept-md/:path*",
        },
        {
          source: "/:path((?!api(?:/|$)|_next(?:/|$)|llms\\.txt$|robots\\.txt$|sitemap\\.xml$).*)",
          has: [
            {
              type: "header",
              key: "accept",
              value: "(.*)text/markdown(.*)",
            },
          ],
          destination: "/api/accept-md/:path*",
        },
      ],
    }
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
    ]
  },
  turbopack: {
    root: __dirname,
  },
}

export default nextConfig
