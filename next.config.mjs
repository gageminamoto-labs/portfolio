import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { withDialKit } from 'dialkit/next'

const __dirname = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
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
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.google.com",
        pathname: "/s2/favicons",
      },
    ],
  },
}

// In `next dev`, lets DialKit's Save changes button write tuned values back
// into the code. It adds nothing to production builds.
export default withDialKit(nextConfig)
