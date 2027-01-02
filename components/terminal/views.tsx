"use client"

import { Children, useEffect, useRef, useState, type ReactNode } from "react"

interface ViewsProps {
  /** What the group is called, for screen readers. */
  label: string
  /** One name for each child, in order. */
  names: string[]
  children: ReactNode
}

/** Shows one child at a time. The arrows, or the left and right keys, go around in a loop. */
export function Views({ label, names, children }: ViewsProps) {
  const [current, setCurrent] = useState(0)
  const [moved, setMoved] = useState(false)
  const count = names.length
  const status = `${current + 1}/${count}`

  const go = (step: number) => {
    setMoved(true)
    setCurrent((index) => (index + step + count) % count)
  }
  const latest = useRef(go)
  useEffect(() => {
    latest.current = go
  })

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const { key, metaKey, ctrlKey, altKey, shiftKey, target } = event
      if (key !== "ArrowLeft" && key !== "ArrowRight") return
      // Something inside the view used the key.
      if (event.defaultPrevented) return
      // Alt or Cmd with an arrow is the browser's own back and forward.
      if (metaKey || ctrlKey || altKey || shiftKey) return
      if (document.documentElement.classList.contains("searching")) return
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")) return
      event.preventDefault()
      latest.current(key === "ArrowRight" ? 1 : -1)
    }
    addEventListener("keydown", handleKey)
    return () => removeEventListener("keydown", handleKey)
  }, [])

  return (
    <div className="views" role="group" aria-label={label}>
      <div className="views-controls" data-no-markdown>
        <button type="button" onClick={() => go(-1)} aria-label="Previous view">
          {"<"}
        </button>
        <span aria-hidden="true">{status}</span>
        <button type="button" onClick={() => go(1)} aria-label="Next view">
          {">"}
        </button>
        <span className="sr-only" role="status">
          {moved && `${names[current]}, ${status}`}
        </span>
      </div>
      {Children.toArray(children).map((child, index) => (
        <div key={names[index]} className={moved ? "view moved" : "view"} hidden={index !== current}>
          {child}
        </div>
      ))}
    </div>
  )
}
