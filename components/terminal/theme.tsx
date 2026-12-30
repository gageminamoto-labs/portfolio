"use client"

import { useTheme } from "next-themes"
import { useCallback, useEffect } from "react"
import { flushSync } from "react-dom"
import { arrive, settle } from "@/lib/terminal/wipe"

/** "system" follows the computer. */
export type ThemeChoice = "light" | "dark" | "system"

/** Switches theme, from the "d" key or from search. The old colors wipe away behind a dithered edge (see "Light and dark" in globals.css). */
export function useThemeSwitch() {
  const { setTheme } = useTheme()

  const change = useCallback(
    (choice: ThemeChoice) => {
      settle()
      flushSync(() => setTheme(choice))
      // next-themes updates the page in an effect. Setting it here too puts it in the same frame.
      const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
      const theme = choice === "system" ? system : choice
      const root = document.documentElement
      root.classList.toggle("dark", theme === "dark")
      root.classList.toggle("light", theme === "light")
      root.style.colorScheme = theme
      arrive("quiet")
    },
    [setTheme]
  )

  const flip = useCallback(() => {
    const theme = document.documentElement.classList.contains("dark") ? "light" : "dark"
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) change(theme)
    else {
      const transition = document.startViewTransition(() => change(theme))
      // Pressing again part way skips the first wipe, which is fine.
      transition.ready.catch(() => {})
      transition.finished.catch(() => {})
    }
  }, [change])

  return { change, flip }
}

const COLORS = { light: "#F9F9FA", dark: "#0B110D" }

/** Keeps the phone's browser bar the same color as the page when the theme was chosen by hand. */
export function ThemeColor() {
  const { resolvedTheme } = useTheme()
  useEffect(() => {
    if (resolvedTheme !== "light" && resolvedTheme !== "dark") return
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = COLORS[resolvedTheme]
    }
  }, [resolvedTheme])
  return null
}
