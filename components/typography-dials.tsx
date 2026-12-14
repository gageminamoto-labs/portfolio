"use client"

import { useEffect } from "react"
import { useDialKit } from "dialkit"

/**
 * Live controls for the site's type and shape (dev only).
 * Defaults mirror the CSS variables in app/globals.css, which are what ships.
 * Use the panel's Copy button, then update those variables to keep a new look.
 */
const TYPOGRAPHY = {
  roundness: [80, 0, 100, 1],
  weightBoost: [110, -100, 300, 10],
  lineHeight: [1, 0.8, 1.6, 0.01],
  kerning: [0.001, -0.05, 0.1, 0.001],
  radius: [8, 0, 32, 1],
} as const satisfies Parameters<typeof useDialKit>[1]

const VARS = [
  "--type-roundness",
  "--type-weight-boost",
  "--type-leading-scale",
  "--type-tracking",
  "--radius",
] as const

export function TypographyDials() {
  const p = useDialKit("Typography", TYPOGRAPHY)

  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty("--type-roundness", String(p.roundness))
    root.setProperty("--type-weight-boost", String(p.weightBoost))
    root.setProperty("--type-leading-scale", String(p.lineHeight))
    root.setProperty("--type-tracking", `${p.kerning}em`)
    root.setProperty("--radius", `${p.radius}px`)
  }, [p.roundness, p.weightBoost, p.lineHeight, p.kerning, p.radius])

  useEffect(() => {
    const root = document.documentElement.style
    return () => VARS.forEach((v) => root.removeProperty(v))
  }, [])

  return null
}
