"use client"

import { usePathname } from "next/navigation"
import { useLayoutEffect } from "react"
import { arrive } from "@/lib/terminal/wipe"
import { takeNavigation } from "@/lib/terminal/navigation"

/** Plays the page's entrance once its real content is in place. */
export function Arrive() {
  const pathname = usePathname()

  useLayoutEffect(() => {
    const how = takeNavigation()
    if (how === "forward") {
      // Next.js scrolls up just after this runs, and the wipe has to measure from the top.
      scrollTo(0, 0)
      arrive(pathname, how)
      return
    }
    if (how === "first") {
      arrive(pathname, how)
      return
    }
    // Going back, wait for the old scroll position to be restored.
    const frame = requestAnimationFrame(() => arrive(pathname, "quiet"))
    return () => cancelAnimationFrame(frame)
  }, [pathname])

  return null
}
