"use client"

import { useTheme } from "next-themes"
import { useCallback, useEffect } from "react"
import { flushSync } from "react-dom"
import { usePathname } from "next/navigation"
import { arrive, settle } from "@/lib/terminal/wipe"

/** Switches theme. The old colors wipe away behind a dithered edge (see "Light and dark" in globals.css). */
export function useThemeSwitch() {
  const { setTheme } = useTheme()
  const pathname = usePathname()

  const change = useCallback(
    (theme: "light" | "dark") => {
      settle()
      flushSync(() => setTheme(theme))
      // next-themes updates the page in an effect. Setting it here too puts it in the same frame.
      const root = document.documentElement
      root.classList.toggle("dark", theme === "dark")
      root.classList.toggle("light", theme === "light")
      root.style.colorScheme = theme
      arrive(pathname, "quiet")
    },
    [pathname, setTheme]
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

export function ThemeButton() {
  const { flip } = useThemeSwitch()
  // Both labels are in the page and the stylesheet shows one, so the server doesn't need to know the theme.
  return (
    <button type="button" className="switch" onClick={flip}>
      <kbd aria-hidden="true">[d] </kbd>
      <span className="on-light">
        <span className="sr-only">Switch to </span>dark<span className="sr-only"> mode</span>
      </span>
      <span className="on-dark">
        <span className="sr-only">Switch to </span>light<span className="sr-only"> mode</span>
      </span>
    </button>
  )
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
