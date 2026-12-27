"use client"

import { useEffect, useRef } from "react"
import { tick } from "@/lib/terminal/columns"

const LINES = ["Why I started", "Hot take:", "Okay so basically", "Notes on", "A short post about"]

/** Someone is still working on the first line. */
export function DraftLine() {
  const text = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let line = 0
    let length = 0
    let direction = 1
    let pause = 0
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    return tick(75, () => {
      if (pause) {
        pause--
        return
      }
      length += direction
      if (text.current) text.current.textContent = LINES[line].slice(0, length)
      if (direction > 0 && length === LINES[line].length) {
        direction = -1
        pause = 16
      } else if (direction < 0 && length <= 0) {
        direction = 1
        length = 0
        line = (line + 1) % LINES.length
        pause = 6
      }
    })
  }, [])

  return (
    <p className="prompt mute" aria-hidden="true" data-no-markdown>
      &gt; <span ref={text}>{LINES[0]}</span>
      <i>_</i>
    </p>
  )
}
