import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  // AGENTS.md is written by hand here; keep `next dev` from appending to it.
  agentRules: false,
  // The dock sits bottom centre and panels top right; keep Next's badge clear of both.
  devIndicators: { position: 'bottom-left' },
  turbopack: {
    root: __dirname,
  },
}

export default nextConfig
