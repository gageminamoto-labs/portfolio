"use client"

import { useEffect, useRef } from "react"
import { countColumns, tick } from "@/lib/terminal/columns"

interface BrokenLineProps {
  message: string
  onRetry: () => void
  busy?: boolean
}

/** The line between you and the page has a break in it. */
export function BrokenLine({ message, onRetry, busy = false }: BrokenLineProps) {
  const line = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const element = line.current
    if (!element) return
    const start = "you "
    const end = " writing"
    const width = countColumns(element) - start.length - end.length
    if (width < 12) return
    const middle = width >> 1
    let step = 0
    return tick(70, () => {
      const dots = [...".".repeat(width)]
      for (let offset = -3; offset <= 3; offset++) dots[middle + offset] = " "
      dots[middle] = step % 2 ? "x" : "X"
      const sent = step % (middle + 4)
      if (sent < middle - 4) dots[sent] = "o"
      element.textContent = start + dots.join("") + end
      step++
    })
  }, [])

  return (
    <section>
      <p ref={line} className="broken-line" aria-hidden="true" data-no-markdown />
      <p role="alert">{message}</p>
      <button type="button" className="prompt" onClick={onRetry} disabled={busy}>
        <span aria-hidden="true">&gt; </span>
        {busy ? "trying" : "try again"}
        <i aria-hidden="true">_</i>
      </button>
    </section>
  )
}
