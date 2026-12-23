'use client'

import { DialRoot } from 'dialkit'
import { ThemeProvider } from 'next-themes'
import { SkulletProvider } from 'skullet/react'
import type { ReactNode } from 'react'

export function Providers({ children }: { children: ReactNode }) {
  return (
    // Light only for now. Dark mode is the same color roles pointing at other
    // values, so it can be turned on here once DESIGN.md defines it.
    <ThemeProvider attribute="class" forcedTheme="light" enableSystem={false} disableTransitionOnChange>
      {/* Loading skeletons take the wireframe's placeholder color. */}
      <SkulletProvider theme={{ light: { base: 'var(--color-placeholder)', highlight: 'rgb(255 255 255 / 0.6)' } }}>
        {children}
      </SkulletProvider>
      {/* DialKit panels appear for any component that calls useDialKit, in development. */}
      <DialRoot />
    </ThemeProvider>
  )
}
