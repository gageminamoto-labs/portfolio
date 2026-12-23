'use client'

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Content, DatasetId, Theme } from './content'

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

function LoadingIcon() {
  return (
    <svg {...ICON}>
      <rect x="2" y="3" width="12" height="3" rx="1.5" />
      <rect x="2" y="8.5" width="8" height="2" rx="1" />
      <rect x="2" y="12" width="5" height="1.5" rx="0.75" />
    </svg>
  )
}

function DataIcon() {
  return (
    <svg {...ICON}>
      <ellipse cx="8" cy="4" rx="5" ry="1.75" />
      <path d="M3 4v8c0 .97 2.24 1.75 5 1.75s5-.78 5-1.75V4M3 8c0 .97 2.24 1.75 5 1.75S13 8.97 13 8" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg {...ICON}>
      <path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6" />
      <circle cx="10" cy="4.5" r="1.5" />
      <circle cx="6" cy="11.5" r="1.5" />
    </svg>
  )
}

export type Testing = {
  loading: boolean
  onLoading: () => void
  datasets: { id: DatasetId; name: string; content: Content }[]
  datasetId: DatasetId
  onDataset: (id: DatasetId) => void
}

export type Settings = {
  spacingChanged: boolean
  onResetSpacing: () => void
  /** Text edits kept in this browser, not yet in the source. */
  textEdits: number
  onResetText: () => void
  /** Writes the text edits into the source, in development only. */
  onApplyText?: () => Promise<void>
  sizeChanged: boolean
  onResetSize: () => void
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
  testing,
  settings,
}: {
  overlays: Record<OverlayId, boolean>
  onToggle: (id: OverlayId) => void
  themes: Theme[]
  themeId: string
  onTheme: (id: string) => void
  /** Agentation, in development only. */
  feedback?: { active: boolean; toggle: () => void }
  /** Loading and data states for testing the card, in development only. */
  testing?: Testing
  settings: Settings
}) {
  const dockRef = useWarmTips()
  return (
    // data-feedback-toolbar: Agentation treats the dock as its own toolbar, so
    // clicks here work as buttons instead of being picked up as annotations.
    <div ref={dockRef} className="dock" data-feedback-toolbar="">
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
        {settings.onApplyText && settings.textEdits > 0 && (
          <ApplyText count={settings.textEdits} apply={settings.onApplyText} />
        )}
      </div>

      <div className="dock-group">
        <ThemeSwitch themes={themes} themeId={themeId} onTheme={onTheme} />
      </div>

      {(testing || feedback) && (
        <div className="dock-group" role="toolbar" aria-label="Testing">
          {testing && (
            <>
              <button
                type="button"
                className="dock-toggle"
                data-overlay="loading"
                aria-label="Loading"
                aria-pressed={testing.loading}
                aria-keyshortcuts="L"
                onClick={testing.onLoading}
              >
                <LoadingIcon />
                <Tip label="Loading" keys={['L']} />
              </button>
              <Menu
                label="Data"
                icon={<DataIcon />}
                keys={['D']}
                pressed={testing.datasetId !== 'demo'}
                overlay="data"
              >
                {(close) =>
                  testing.datasets.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      role="menuitemradio"
                      className="menu-item"
                      aria-checked={d.id === testing.datasetId}
                      onClick={() => {
                        testing.onDataset(d.id)
                        close()
                      }}
                    >
                      <span>{d.name}</span>
                      <span className="menu-meta">{count(d.content)}</span>
                    </button>
                  ))
                }
              </Menu>
            </>
          )}
          {feedback && (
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
          )}
        </div>
      )}

      <div className="dock-group">
        <Menu label="Settings" icon={<SettingsIcon />} overlay="settings">
          {(close) => (
            <>
              <div className="menu-heading">Reset</div>
              {(
                [
                  ['Spacing', settings.spacingChanged, settings.onResetSpacing],
                  ['Text edits', settings.textEdits > 0, settings.onResetText],
                  ['Card size', settings.sizeChanged, settings.onResetSize],
                ] as const
              ).map(([name, changed, reset]) => (
                <button
                  key={name}
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  disabled={!changed}
                  onClick={() => {
                    reset()
                    close()
                  }}
                >
                  <span>{name}</span>
                  <span className="menu-meta">{changed ? 'Changed' : 'Default'}</span>
                </button>
              ))}
            </>
          )}
        </Menu>
      </div>
    </div>
  )
}

/** Matches the tooltip's hover delay in engine.css. */
const TIP_DELAY = 250
/** How long the dock stays warm after the pointer leaves it. */
const TIP_COOL = 300

/**
 * Marks the dock warm once a tooltip has had time to show, so the next one
 * appears without waiting; it cools down shortly after the pointer leaves.
 */
function useWarmTips() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const dock = ref.current
    if (!dock) return
    let warmTimer = 0
    let coolTimer = 0

    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      window.clearTimeout(coolTimer)
      if (dock.hasAttribute('data-warm') || warmTimer) return
      if (!(e.target as HTMLElement).closest('.dock-toggle')) return
      warmTimer = window.setTimeout(() => dock.setAttribute('data-warm', ''), TIP_DELAY)
    }
    const leave = () => {
      window.clearTimeout(warmTimer)
      warmTimer = 0
      coolTimer = window.setTimeout(() => dock.removeAttribute('data-warm'), TIP_COOL)
    }

    dock.addEventListener('pointerover', over)
    dock.addEventListener('pointerleave', leave)
    return () => {
      window.clearTimeout(warmTimer)
      window.clearTimeout(coolTimer)
      dock.removeEventListener('pointerover', over)
      dock.removeEventListener('pointerleave', leave)
    }
  }, [])

  return ref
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
      aria-label={`View: ${current.name}. Switch to ${next.name}`}
      aria-keyshortcuts="W"
      onClick={() => onTheme(next.id)}
    >
      <span className="chip" data-ink={current.ink} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <Tip label={current.name} keys={['W']} />
    </button>
  )
}

function count(content: Content) {
  const n = (content.lead ? 1 : 0) + content.briefs.length + content.shelf.length
  return `${n.toLocaleString()} ${n === 1 ? 'item' : 'items'}`
}

/** A dock button that opens a small menu above it. */
function Menu({
  label,
  icon,
  keys,
  pressed = false,
  overlay,
  children,
}: {
  label: string
  icon: ReactNode
  keys?: string[]
  /** Shows the button as on, when the menu's choice isn't the default. */
  pressed?: boolean
  overlay: string
  children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const buttonId = useId()
  // Found by id, not a ref, so the menu's items can call it.
  const close = useCallback(() => {
    setOpen(false)
    document.getElementById(buttonId)?.focus()
  }, [buttonId])

  useEffect(() => {
    if (!open) return
    const root = rootRef.current
    root?.querySelector<HTMLElement>('[role^="menuitem"]:not(:disabled)')?.focus()

    const away = (e: PointerEvent) => {
      if (!root?.contains(e.target as Node)) setOpen(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const items = [...(root?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)') ?? [])]
        const i = items.indexOf(document.activeElement as HTMLElement)
        const next = e.key === 'ArrowDown' ? i + 1 : i - 1
        items[(next + items.length) % items.length]?.focus()
      }
    }
    document.addEventListener('pointerdown', away, true)
    // Capture, so Esc closes the menu before it closes anything else.
    window.addEventListener('keydown', key, true)
    return () => {
      document.removeEventListener('pointerdown', away, true)
      window.removeEventListener('keydown', key, true)
    }
  }, [open, close])

  return (
    <div ref={rootRef} className="dock-menu-root">
      <button
        id={buttonId}
        type="button"
        className="dock-toggle"
        data-overlay={overlay}
        data-open={open || undefined}
        aria-label={label}
        aria-pressed={pressed}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-keyshortcuts={keys?.join('+')}
        onClick={() => setOpen((o) => !o)}
      >
        {icon}
        <Tip label={label} keys={keys} />
      </button>
      {open && (
        <div id={menuId} className="dock-menu" role="menu" aria-label={label}>
          {children(close)}
        </div>
      )}
    </div>
  )
}

/**
 * Shown in the dock only while text edits are waiting: writes them into the
 * source. ⌘S does the same.
 */
function ApplyText({ count, apply }: { count: number; apply: () => Promise<void> }) {
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle')

  const run = useCallback(async () => {
    setState('saving')
    try {
      await apply()
      setState('idle')
    } catch (error) {
      console.error(error)
      setState('failed')
    }
  }, [apply])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 's' || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return
      e.preventDefault()
      void run()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [run])

  const edits = `${count} ${count === 1 ? 'edit' : 'edits'}`
  return (
    <button
      type="button"
      className="dock-toggle dock-apply"
      data-state={state}
      aria-label={state === 'failed' ? `Applying ${edits} failed. Try again` : `Apply ${edits} to source`}
      aria-keyshortcuts="Meta+S Control+S"
      disabled={state === 'saving'}
      onClick={run}
    >
      {state === 'saving' ? 'Applying…' : state === 'failed' ? 'Retry' : `Apply ${count.toLocaleString()}`}
      <Tip label={state === 'failed' ? 'Couldn’t write to the source' : `Apply ${edits} to source`} keys={['⌘', 'S']} />
    </button>
  )
}
