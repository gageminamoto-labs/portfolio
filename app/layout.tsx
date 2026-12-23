import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import 'dialkit/styles.css'
import { Providers } from '@/components/providers'
import './globals.css'

// Allo (SIL OFL 1.1): https://github.com/joshpuckett/allo
const allo = localFont({
  variable: '--font-allo',
  display: 'swap',
  src: [{ path: './fonts/allo/AlloVariable.woff2', weight: '100 900', style: 'normal' }],
})

const SITE_URL = 'https://gageminamoto.com'
const SITE_NAME = 'Gage Minamoto'
const SITE_DESCRIPTION =
  "Designer building everyday products. Growing Hawai'i's local design community."

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_US', title: SITE_NAME, description: SITE_DESCRIPTION },
  icons: {
    icon: [
      { url: '/favicon-light.svg?v=3', media: '(prefers-color-scheme: light)', type: 'image/svg+xml' },
      { url: '/favicon-dark.svg?v=3', media: '(prefers-color-scheme: dark)', type: 'image/svg+xml' },
      { url: '/favicon.svg?v=3', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png?v=3', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png?v=3', sizes: '16x16', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png?v=3',
    other: [{ rel: 'manifest', url: '/site.webmanifest' }],
  },
}

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: '#e7eae6',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${allo.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
