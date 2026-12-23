'use client'

import { useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'

/** Card size set by hand. `null` on an axis means it follows the window. */
export type CardSize = { w: number | null; h: number | null }

const MIN_W = 320
const MIN_H = 240
const STEP_W = 8
const STEP_H = 4

type Edge = { id: string; label: string; x: -1 | 0 | 1; y: -1 | 0 | 1 }

const EDGES: Edge[] = [
  { id: 'top', label: 'top', x: 0, y: -1 },
  { id: 'right', label: 'right', x: 1, y: 0 },
  { id: 'bottom', label: 'bottom', x: 0, y: 1 },
  { id: 'left', label: 'left', x: -1, y: 0 },
  { id: 'top-left', label: 'top left', x: -1, y: -1 },
  { id: 'top-right', label: 'top right', x: 1, y: -1 },
  { id: 'bottom-right', label: 'bottom right', x: 1, y: 1 },
  { id: 'bottom-left', label: 'bottom left', x: -1, y: 1 },
]

const snap = (v: number, step: number) => Math.round(v / step) * step

/** Room the workspace leaves for the card. */
function maxWidth(frame: HTMLElement) {
  const host = frame.parentElement
  if (!host) return Infinity
  const cs = getComputedStyle(host)
  return host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
}

/**
 * Grips on every edge and corner of the card. The card stays centred, so
 * dragging one edge moves both: the card grows by twice the drag.
 */
export function Resizer({
  frameRef,
  size,
  onSize,
}: {
  frameRef: RefObject<HTMLElement | null>
  size: CardSize
  onSize: (size: CardSize) => void
}) {
  const drag = useRef<{ edge: Edge; x: number; y: number; w: number; h: number; max: number } | null>(null)
  const [live, setLive] = useState<{ w: number; h: number } | null>(null)

  const resize = (edge: Edge, w: number, h: number, max: number) => {
    const next: CardSize = { ...size }
    const shown = { w, h }
    if (edge.x) shown.w = next.w = Math.min(Math.max(snap(w, STEP_W), MIN_W), snap(max, STEP_W) || max)
    if (edge.y) shown.h = next.h = Math.max(snap(h, STEP_H), MIN_H)
    onSize(next)
    return shown
  }

  const down = (edge: Edge) => (e: PointerEvent<HTMLButtonElement>) => {
    const frame = frameRef.current
    if (!frame || e.button !== 0) return
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // A pointer that is already gone can't be captured; the drag still works.
    }
    const r = frame.getBoundingClientRect()
    drag.current = { edge, x: e.clientX, y: e.clientY, w: r.width, h: r.height, max: maxWidth(frame) }
    setLive({ w: Math.round(r.width), h: Math.round(r.height) })
    document.documentElement.dataset.resizing = edge.id
  }

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    // The grip follows the pointer along its edge.
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--at', `${e.currentTarget.dataset.axis === 'x' ? e.clientY - rect.top : e.clientX - rect.left}px`)

    const d = drag.current
    if (!d) return
    const w = d.w + 2 * d.edge.x * (e.clientX - d.x)
    const h = d.h + 2 * d.edge.y * (e.clientY - d.y)
    const shown = resize(d.edge, w, h, d.max)
    setLive({ w: Math.round(shown.w), h: Math.round(shown.h) })
  }

  const up = () => {
    drag.current = null
    setLive(null)
    delete document.documentElement.dataset.resizing
  }

  // Double-click: that axis follows the window again.
  const reset = (edge: Edge) => () => {
    onSize({ w: edge.x ? null : size.w, h: edge.y ? null : size.h })
  }

  const key = (edge: Edge) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const frame = frameRef.current
    if (!frame) return
    const step = e.shiftKey ? 8 : 1
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (!(dx && edge.x) && !(dy && edge.y)) return
    e.preventDefault()
    const r = frame.getBoundingClientRect()
    resize(edge, r.width + dx * edge.x * STEP_W * step * 2, r.height + dy * edge.y * STEP_H * step * 2, maxWidth(frame))
  }

  return (
    <>
      {EDGES.map((edge) => (
        <button
          key={edge.id}
          type="button"
          className="handle"
          data-edge={edge.id}
          data-axis={edge.x && edge.y ? 'xy' : edge.x ? 'x' : 'y'}
          aria-label={`Resize from the ${edge.label}`}
          onPointerDown={down(edge)}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onLostPointerCapture={up}
          onDoubleClick={reset(edge)}
          onKeyDown={key(edge)}
        >
          <i />
        </button>
      ))}
      {live && (
        <p className="size-badge" aria-live="polite">
          {live.w} × {live.h}
        </p>
      )}
    </>
  )
}
