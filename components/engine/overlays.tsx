'use client'

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

export type Metrics = { width: number; columns: number; gutter: number; margin: number }

/** The view the person is looking at: the reader when open, else the overview. */
function activeView(card: HTMLElement): HTMLElement | null {
  return (
    card.querySelector<HTMLElement>('.reader [data-view]') ??
    card.querySelector<HTMLElement>('[data-view]')
  )
}

/* Grid ------------------------------------------------------------------ */

export function GridOverlay() {
  return (
    <div className="overlay grid-overlay" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  )
}

/* Spacing --------------------------------------------------------------- */

/** The spacing values the card is built from, named for what they space. */
export const SPACING_TOKENS: Record<string, string> = {
  '--margin': 'Margin',
  '--space-section': 'Section',
  '--gutter': 'Gutter',
  '--space-item': 'Item',
  '--space-head': 'Heading',
  '--space-text': 'Text',
}

const STEPS = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64]

export type SpacingOverrides = Record<string, number>

type Band = {
  key: string
  x: number
  y: number
  w: number
  h: number
  value: number
  axis: 'x' | 'y'
  token: string
}
type Box = { left: number; top: number; right: number; bottom: number }

function intersect(a: Box, b: Box): Box | null {
  const box = {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  }
  return box.right - box.left > 0.5 && box.bottom - box.top > 0.5 ? box : null
}

/*
 * Elements say what spaces them:
 *   data-pad="--margin"                    padding on every side
 *   data-gap="y:--space-item"              gaps between children, stacked
 *   data-gap="x:--gutter:--space-section"  side by side; the last token is
 *                                          the gap once the row wraps
 */
function measureSpacing(card: HTMLElement): Band[] {
  const view = activeView(card)
  if (!view) return []
  const cardBox = card.getBoundingClientRect()
  const bands: Band[] = []

  const push = (box: Box, value: number, axis: 'x' | 'y', token: string, clip: Box) => {
    const seen = intersect(box, clip)
    if (!seen || value < 1) return
    bands.push({
      key: `${axis}${Math.round(box.left)}:${Math.round(box.top)}:${bands.length}`,
      x: seen.left - cardBox.left,
      y: seen.top - cardBox.top,
      w: seen.right - seen.left,
      h: seen.bottom - seen.top,
      value: Math.round(value),
      axis,
      token,
    })
  }

  const padded = [view, ...view.querySelectorAll<HTMLElement>('[data-pad]')]
  for (const el of padded) {
    const token = el.getAttribute('data-pad')
    if (!token) continue
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    const t = parseFloat(cs.paddingTop)
    const b = parseFloat(cs.paddingBottom)
    const l = parseFloat(cs.paddingLeft)
    const rt = parseFloat(cs.paddingRight)
    push({ left: r.left, top: r.top, right: r.right, bottom: r.top + t }, t, 'y', token, cardBox)
    push({ left: r.left, top: r.bottom - b, right: r.right, bottom: r.bottom }, b, 'y', token, cardBox)
    push({ left: r.left, top: r.top + t, right: r.left + l, bottom: r.bottom - b }, l, 'x', token, cardBox)
    push({ left: r.right - rt, top: r.top + t, right: r.right, bottom: r.bottom - b }, rt, 'x', token, cardBox)
  }

  const groups = [view, ...view.querySelectorAll<HTMLElement>('[data-gap]')]
  for (const el of groups) {
    const [axis, token, stackToken = token] = (el.getAttribute('data-gap') ?? '').split(':')
    if ((axis !== 'x' && axis !== 'y') || !token) continue
    const clipEl = el.closest<HTMLElement>('[data-clip]')
    const clip = clipEl ? intersect(clipEl.getBoundingClientRect(), cardBox) : cardBox
    if (!clip) continue
    const rects = Array.from(el.children)
      .map((c) => c.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
    for (let i = 0; i < rects.length - 1; i++) {
      const a = rects[i]
      const b = rects[i + 1]
      // A row that has wrapped into a stack is measured as the stack it is.
      if (axis === 'y' || b.left - a.right < 1) {
        const left = Math.min(a.left, b.left)
        const right = Math.max(a.right, b.right)
        push({ left, top: a.bottom, right, bottom: b.top }, b.top - a.bottom, 'y', axis === 'y' ? token : stackToken, clip)
      } else {
        const top = Math.min(a.top, b.top)
        const bottom = Math.max(a.bottom, b.bottom)
        push({ left: a.right, top, right: b.left, bottom }, b.left - a.right, 'x', token, clip)
      }
    }
  }
  return bands
}

type Picked = { token: string; x: number; y: number; above: boolean }

/**
 * Measures every gap in the card. Click one to change the spacing value it
 * comes from; every gap built from that value moves with it.
 */
export function SpacingOverlay({
  cardRef,
  layoutKey,
  overrides,
  onChange,
}: {
  cardRef: RefObject<HTMLElement | null>
  layoutKey: string
  overrides: SpacingOverrides
  onChange: (token: string, value: number | null) => void
}) {
  const [bands, setBands] = useState<Band[]>([])
  const [radius, setRadius] = useState('0px')
  const [picked, setPicked] = useState<Picked | null>(null)
  const [hoverToken, setHoverToken] = useState<string | null>(null)
  const [values, setValues] = useState<Record<string, number>>({})
  const rootRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    let frame = 0
    const measure = () => {
      setBands(measureSpacing(card))
      const cs = getComputedStyle(card)
      setRadius(cs.borderRadius)
      setValues(
        Object.fromEntries(
          Object.keys(SPACING_TOKENS).map((t) => [t, Math.round(parseFloat(cs.getPropertyValue(t)) || 0)]),
        ),
      )
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    measure()
    // Fonts can settle after first paint and move every line.
    document.fonts?.ready.then(schedule)
    const ro = new ResizeObserver(schedule)
    ro.observe(card)
    card.addEventListener('scroll', schedule, { capture: true, passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      card.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
    }
  }, [cardRef, layoutKey])

  // Click away or Esc closes the picker.
  useEffect(() => {
    if (!picked) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPicked(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setPicked(null)
      }
    }
    document.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [picked])

  const pick = (b: Band) => {
    if (picked?.token === b.token) {
      setPicked(null)
      return
    }
    const height = cardRef.current?.getBoundingClientRect().height ?? 0
    const cy = b.y + b.h / 2
    setPicked({ token: b.token, x: b.x + b.w / 2, y: cy, above: cy > height / 2 })
  }

  const lit = picked?.token ?? hoverToken

  return (
    <div ref={rootRef} className="spacing-overlay" data-lit={lit ? '' : undefined}>
      <div className="band-clip" style={{ borderRadius: radius }}>
        {bands.map((b) => {
          // A band scrolled half out of view has no room for its number.
          const roomy =
            b.axis === 'y' ? b.w >= 28 && b.h >= b.value * 0.75 : b.h >= 16 && b.w >= b.value * 0.75
          return (
            <button
              key={b.key}
              type="button"
              className="band"
              data-axis={b.axis}
              data-lit={lit === b.token ? '' : undefined}
              aria-label={`${SPACING_TOKENS[b.token] ?? b.token}, ${b.value}`}
              style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
              onClick={() => pick(b)}
              onPointerEnter={() => setHoverToken(b.token)}
              onPointerLeave={() => setHoverToken(null)}
            >
              {roomy && <b>{b.value}</b>}
            </button>
          )
        })}
      </div>

      {picked && (
        <SpacingPicker
          key={picked.token}
          picked={picked}
          value={values[picked.token] ?? 0}
          changed={picked.token in overrides}
          onChange={(v) => onChange(picked.token, v)}
        />
      )}
    </div>
  )
}

function SpacingPicker({
  picked,
  value,
  changed,
  onChange,
}: {
  picked: Picked
  value: number
  changed: boolean
  onChange: (value: number | null) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [left, setLeft] = useState(picked.x)

  // Keep the picker inside the frame, and put the keyboard on the slider.
  useLayoutEffect(() => {
    const el = ref.current
    const frame = el?.parentElement
    if (!el || !frame) return
    const half = el.offsetWidth / 2
    setLeft(Math.min(Math.max(picked.x, half + 8), frame.clientWidth - half - 8))
    el.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true })
  }, [picked.x])

  const name = SPACING_TOKENS[picked.token] ?? picked.token
  // The slider moves through the spacing steps; a value between steps sits on the nearest.
  const index = STEPS.reduce((best, step, i) => (Math.abs(step - value) < Math.abs(STEPS[best] - value) ? i : best), 0)

  return (
    <div
      ref={ref}
      className="spacing-picker"
      data-above={picked.above ? '' : undefined}
      style={{ left, top: picked.y }}
    >
      <div className="picker-head">
        <span>{name}</span>
        <span className="picker-value">{value}</span>
        {changed && (
          <button type="button" className="picker-reset" onClick={() => onChange(null)}>
            Reset
          </button>
        )}
      </div>
      <input
        type="range"
        className="picker-slider"
        min={0}
        max={STEPS.length - 1}
        step={1}
        value={index}
        aria-label={`${name} spacing`}
        aria-valuetext={`${value} pixels`}
        style={{ '--fill': `${(index / (STEPS.length - 1)) * 100}%` } as React.CSSProperties}
        onChange={(e) => onChange(STEPS[Number(e.target.value)])}
      />
      <div className="picker-scale" aria-hidden="true">
        <span>{STEPS[0]}</span>
        <span>{STEPS[STEPS.length - 1]}</span>
      </div>
    </div>
  )
}

/* Type ------------------------------------------------------------------ */

type Role = { name: string; size: number; line: number; weight: string; tracking: string; family: string }

function measureType(card: HTMLElement): Role[] {
  const view = activeView(card)
  if (!view) return []
  const roles = new Map<string, Role>()
  for (const el of view.querySelectorAll<HTMLElement>('[data-type]')) {
    const name = el.dataset.type!
    if (roles.has(name) || el.getClientRects().length === 0) continue
    const cs = getComputedStyle(el)
    const size = parseFloat(cs.fontSize)
    const spacing = parseFloat(cs.letterSpacing)
    roles.set(name, {
      name,
      size,
      line: Math.round(parseFloat(cs.lineHeight)),
      weight: cs.fontWeight,
      tracking: Number.isFinite(spacing) && spacing !== 0 ? `${+((spacing / size) * 100).toFixed(1)}%` : '0',
      family: cs.fontFamily,
    })
  }
  return [...roles.values()].sort((a, b) => b.size - a.size)
}

export function TypePanel({
  cardRef,
  layoutKey,
}: {
  cardRef: RefObject<HTMLElement | null>
  layoutKey: string
}) {
  const [roles, setRoles] = useState<Role[]>([])
  const [focus, setFocus] = useState<string | null>(null)

  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    const measure = () => setRoles(measureType(card))
    measure()
    document.fonts?.ready.then(measure)
  }, [cardRef, layoutKey])

  // Pointing at text in the card picks its row here, and the other way round.
  useEffect(() => {
    const card = cardRef.current
    if (!card) return
    const over = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-type]')
      setFocus(el?.dataset.type ?? null)
    }
    const leave = () => setFocus(null)
    card.addEventListener('pointerover', over)
    card.addEventListener('pointerleave', leave)
    return () => {
      card.removeEventListener('pointerover', over)
      card.removeEventListener('pointerleave', leave)
    }
  }, [cardRef])

  useEffect(() => {
    const card = cardRef.current
    if (!card) return
    const marked: HTMLElement[] = []
    if (focus) {
      for (const el of card.querySelectorAll<HTMLElement>('[data-type]')) {
        if (el.dataset.type === focus) {
          el.setAttribute('data-type-hit', '')
          marked.push(el)
        }
      }
      card.setAttribute('data-type-focus', '')
    }
    return () => {
      marked.forEach((el) => el.removeAttribute('data-type-hit'))
      card.removeAttribute('data-type-focus')
    }
  }, [cardRef, focus, layoutKey])

  return (
    <aside className="type-panel" aria-label="Type styles in view">
      <ul>
        {roles.map((r) => (
          <li key={r.name}>
            <button
              type="button"
              data-active={focus === r.name ? '' : undefined}
              onPointerEnter={() => setFocus(r.name)}
              onPointerLeave={() => setFocus(null)}
              onFocus={() => setFocus(r.name)}
              onBlur={() => setFocus(null)}
            >
              <span
                className="specimen"
                style={{
                  fontSize: Math.min(r.size, 24),
                  fontWeight: r.weight,
                  letterSpacing: r.tracking === '0' ? undefined : `${parseFloat(r.tracking) / 100}em`,
                }}
              >
                {r.name}
              </span>
              <span className="spec">
                <span>
                  {r.size}/{r.line}
                </span>
                <span>{r.weight}</span>
                <span>{r.tracking}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="type-foot">Size/line, weight, tracking. Lines sit on a 4px baseline.</p>
    </aside>
  )
}
