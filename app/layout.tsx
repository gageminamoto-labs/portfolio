import type { Metadata, Viewport } from "next"
import { JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { DevPanels } from "@/components/dev-panels"
import { Terminal } from "@/components/terminal/terminal"
import { ThemeProvider } from "@/components/theme-provider"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, pageMetadata } from "@/lib/site"
import "./globals.css"

// globals.css has its own stand-in fonts, matched to the character width.
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-jetbrains",
  adjustFontFallback: false,
})
const enableAgentation = process.env.NEXT_PUBLIC_ENABLE_AGENTATION !== "false"

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata({ title: SITE_NAME, description: SITE_DESCRIPTION }),
  icons: {
    icon: [
      { url: "/favicon-32x32.png?v=4", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png?v=4", sizes: "16x16", type: "image/png" },
      // Follows the light or dark theme by itself.
      { url: "/favicon.svg?v=4", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png?v=4",
    other: [{ rel: "manifest", url: "/site.webmanifest" }],
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F9F9FA" },
    { media: "(prefers-color-scheme: dark)", color: "#0B110D" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={jetbrainsMono.variable} suppressHydrationWarning>
      <body>
        <a href="#main-content" data-no-markdown className="skip">
          Skip to content
        </a>
        {/* Follows the computer until a theme is chosen, then keeps that choice. The storage key is new so everyone starts from the computer's theme once. */}
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          storageKey="theme-choice"
        >
          <Terminal>{children}</Terminal>
        </ThemeProvider>
        <script src="https://inflight.co/widget.js" data-org="yykr0g17" async></script>
        <Analytics />
        <SpeedInsights />
        {process.env.NODE_ENV === "development" && enableAgentation && <DevPanels />}
      </body>
    </html>
  )
}
