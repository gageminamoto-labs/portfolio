"use client"

import { useEffect, useRef, useState } from "react"
import { portfolioData } from "@/lib/portfolio-data"

/** Copies the address. If copying isn't possible, it opens the mail app instead. */
export function EmailPrompt() {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(portfolioData.email)
    } catch {
      window.location.href = `mailto:${portfolioData.email}`
      return
    }
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 1600)
  }

  return (
    <a
      className="prompt"
      href={`mailto:${portfolioData.email}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey) return
        event.preventDefault()
        void copy()
      }}
    >
      <span aria-hidden="true">&gt; </span>
      {/* Both labels are eight characters, so nothing beside them moves. */}
      <span aria-live="polite">
        {copied ? (
          <>
            copied <b aria-hidden="true">✓</b>
          </>
        ) : (
          "email me"
        )}
      </span>
      <i aria-hidden="true">_</i>
    </a>
  )
}
