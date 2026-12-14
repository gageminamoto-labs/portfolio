"use client"

import { useEffect } from "react"
import { useDialKit } from "dialkit"

/**
 * Live controls for the site's type and shape (dev only).
 * Defaults mirror the CSS variables in app/globals.css, which are what ships.
 * Use the panel's Copy button, then update those variables to keep a new look.
 */
const TYPOGRAPHY = {
  roundness: [100, 0, 100, 1],
  weightBoost: [100, -100, 300, 10],
  radius: [14, 0, 32, 1],
} as const satisfies Parameters<typeof useDialKit>[1]

const VARS = ["--type-roundness", "--type-weight-boost", "--radius"] as const

export function TypographyDials() {
  const p = useDialKit("Typography", TYPOGRAPHY)

  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty("--type-roundness", String(p.roundness))
    root.setProperty("--type-weight-boost", String(p.weightBoost))
    root.setProperty("--radius", `${p.radius}px`)
  }, [p.roundness, p.weightBoost, p.radius])

  useEffect(() => {
    const root = document.documentElement.style
    return () => VARS.forEach((v) => root.removeProperty(v))
  }, [])

  return null
}
