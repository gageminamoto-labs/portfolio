"use client"

import { usePathname } from "next/navigation"
import { useLayoutEffect, useRef } from "react"
import { arrive } from "@/lib/terminal/wipe"
import { takeNavigation, type Navigation } from "@/lib/terminal/navigation"

/** Plays the page's entrance once its real content is in place. */
export function Arrive() {
  const pathname = usePathname()
  const arrival = useRef<{ pathname: string; how: Navigation } | null>(null)

  useLayoutEffect(() => {
    // In development React runs this twice. The second run must not count as another page.
    if (arrival.current?.pathname !== pathname) arrival.current = { pathname, how: takeNavigation() }
    const { how } = arrival.current
    if (how === "first") {
      arrive(how)
      return
    }
    if (how === "forward") {
      // Next.js scrolls up just after this runs, and the wipe has to measure from the top.
      scrollTo(0, 0)
      arrive(how)
      return
    }
    // Going back, wait for the old scroll position to be restored.
    const frame = requestAnimationFrame(() => arrive(how))
    return () => cancelAnimationFrame(frame)
  }, [pathname])

  return null
}
