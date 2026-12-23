'use client'

import type { ReactNode } from 'react'
import type { Theme } from './content'

export type OverlayId = 'grid' | 'spacing' | 'type'

const ICON = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

function GridIcon() {
  return (
    <svg {...ICON}>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M6 2.5v11M10 2.5v11" />
    </svg>
  )
}

function SpacingIcon() {
  return (
    <svg {...ICON}>
      <path d="M2.5 2.5h11M2.5 13.5h11M8 5v6M6.25 6.75 8 5l1.75 1.75M6.25 9.25 8 11l1.75-1.75" />
    </svg>
  )
}

function TypeIcon() {
  return (
    <svg {...ICON}>
      <path d="M3 4.5V3h10v1.5M8 3v10M6 13h4" />
    </svg>
  )
}

function FeedbackIcon() {
  return (
    <svg {...ICON}>
      <path d="M3.5 3h9a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5H8l-3 2.5V11.5H3.5A1.5 1.5 0 0 1 2 10V4.5A1.5 1.5 0 0 1 3.5 3Z" />
      <path d="M5.5 7.25h5" />
    </svg>
  )
}

const TOGGLES: { id: OverlayId; label: string; key: string; icon: ReactNode }[] = [
  { id: 'grid', label: 'Grid', key: 'G', icon: <GridIcon /> },
  { id: 'spacing', label: 'Spacing', key: 'S', icon: <SpacingIcon /> },
  { id: 'type', label: 'Type', key: 'T', icon: <TypeIcon /> },
]

export function Dock({
  overlays,
  onToggle,
  themes,
  themeId,
  onTheme,
  feedback,
}: {
  overlays: Record<OverlayId, boolean>
  onToggle: (id: OverlayId) => void
  themes: Theme[]
  themeId: string
  onTheme: (id: string) => void
  /** Agentation, in development only. */
  feedback?: { active: boolean; toggle: () => void }
}) {
  return (
    // data-feedback-toolbar: Agentation treats the dock as its own toolbar, so
    // clicks here work as buttons instead of being picked up as annotations.
    <div className="dock" data-feedback-toolbar="">
      <div className="dock-group" role="toolbar" aria-label="Overlays">
        {TOGGLES.map((t) => (
          <button
            key={t.id}
            type="button"
            className="dock-toggle"
            data-overlay={t.id}
            aria-label={t.label}
            aria-pressed={overlays[t.id]}
            aria-keyshortcuts={t.key}
            onClick={() => onToggle(t.id)}
          >
            {t.icon}
            <Tip label={t.label} keys={[t.key]} />
          </button>
        ))}
      </div>

      <div className="dock-group">
        <ThemeSwitch themes={themes} themeId={themeId} onTheme={onTheme} />
      </div>

      {feedback && (
        <div className="dock-group">
          <button
            type="button"
            className="dock-toggle"
            data-overlay="feedback"
            aria-label="Agentation"
            aria-pressed={feedback.active}
            aria-keyshortcuts="Meta+Shift+F Control+Shift+F"
            onClick={feedback.toggle}
          >
            <FeedbackIcon />
            <Tip label="Agentation" keys={['⌘', '⇧', 'F']} />
          </button>
        </div>
      )}
    </div>
  )
}

/** The button's name and shortcut, shown above it on hover or keyboard focus. */
function Tip({ label, keys = [] }: { label: string; keys?: string[] }) {
  return (
    <span className="tip" aria-hidden="true">
      <span className="tip-label">{label}</span>
      {keys.map((k) => (
        <kbd key={k}>{k}</kbd>
      ))}
    </span>
  )
}

/** One button: shows the content in view, and switches to the next on click. */
function ThemeSwitch({
  themes,
  themeId,
  onTheme,
}: {
  themes: Theme[]
  themeId: string
  onTheme: (id: string) => void
}) {
  const i = Math.max(0, themes.findIndex((t) => t.id === themeId))
  const current = themes[i]
  const next = themes[(i + 1) % themes.length]
  return (
    <button
      type="button"
      className="dock-toggle dock-theme"
      aria-label={`Content: ${current.name}. Switch to ${next.name}`}
      onClick={() => onTheme(next.id)}
    >
      <span className="chip" data-ink={current.ink} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <Tip label={current.name} />
    </button>
  )
}
