'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { Skeleton } from 'skullet/react'
import { DATASETS, THEMES, allStories, type Content, type DatasetId, type Story } from './content'
import { useUrlParam } from './url-state'
import { Dock, type OverlayId } from './dock'
import { Resizer, type CardSize } from './resize'
import { FeedbackTool, useFeedback } from './feedback'
import { Copy, CopyProvider, useCopyEditable, useCopyEditing, useCopyText } from './copy'
import { GridOverlay, SpacingOverlay, TypePanel, type Metrics, type SpacingOverrides } from './overlays'
import './engine.css'

const DEV = process.env.NODE_ENV === 'development'

const FLY = { viewTransitionName: 'story-media' } as const

/** Run a state change inside a view transition, so shared elements travel. */
function withTransition(update: () => void) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce || typeof document.startViewTransition !== 'function') {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}

export function Engine() {
  const [themeId, setThemeId] = useState(THEMES[0].id)
  // Wireframe draws the text as bars; Text shows the words.
  const cycleView = useCallback(
    () => setThemeId((id) => THEMES[(THEMES.findIndex((t) => t.id === id) + 1) % THEMES.length].id),
    [],
  )
  const [overlays, setOverlays] = useState<Record<OverlayId, boolean>>({
    grid: false,
    spacing: false,
    type: false,
  })
  const [openId, setOpenId] = useState<string | null>(null)
  // The story whose picture travels between the overview and the reader.
  const [flyId, setFlyId] = useState<string | null>(null)
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [spacing, setSpacing] = useState<SpacingOverrides>({})
  const [size, setSize] = useState<CardSize>({ w: null, h: null })
  const frameRef = useRef<HTMLDivElement>(null)

  const feedback = useFeedback()
  const cardRef = useRef<HTMLElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const copy = useCopyEditing(cardRef, overlays.type)

  const changeSpacing = useCallback((token: string, value: number | null) => {
    setSpacing((s) => {
      const next = { ...s }
      if (value === null) delete next[token]
      else next[token] = value
      return next
    })
  }, [])

  // Development tools for testing the card: its loading state and its data.
  const [dataParam, setDataParam] = useUrlParam('data')
  const [loadingParam, setLoadingParam] = useUrlParam('loading')
  const dataset = (DEV && DATASETS.find((d) => d.id === dataParam)) || DATASETS[0]
  const loading = DEV && loadingParam !== null
  const setDataset = useCallback((id: DatasetId) => setDataParam(id === 'demo' ? null : id), [setDataParam])
  const toggleLoading = useCallback(() => setLoadingParam(loading ? null : ''), [loading, setLoadingParam])
  const cycleDataset = useCallback(() => {
    const i = DATASETS.findIndex((d) => d.id === dataset.id)
    setDataset(DATASETS[(i + 1) % DATASETS.length].id)
  }, [dataset.id, setDataset])

  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0]
  const content = dataset.content
  const stories = allStories(content)
  const open = openId ? stories.find((s) => s.id === openId) ?? null : null

  const toggle = useCallback((id: OverlayId) => {
    setOverlays((o) => ({ ...o, [id]: !o[id] }))
  }, [])

  const openStory = useCallback((id: string) => {
    if (document.activeElement instanceof HTMLElement && !document.activeElement.closest('.reader')) {
      returnFocus.current = document.activeElement
    }
    flushSync(() => setFlyId(id))
    withTransition(() => setOpenId(id))
  }, [])

  const closeStory = useCallback(() => {
    withTransition(() => setOpenId(null))
  }, [])

  // Back in the overview, focus returns to the story that was opened.
  useEffect(() => {
    if (!openId) returnFocus.current?.focus({ preventScroll: true })
  }, [openId])

  // Card width and the layout values that follow from it.
  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return
    const read = () => {
      const cs = getComputedStyle(card)
      const next: Metrics = {
        width: Math.round(card.getBoundingClientRect().width),
        columns: parseInt(cs.getPropertyValue('--k'), 10) || 1,
        gutter: parseFloat(cs.getPropertyValue('--gutter')) || 0,
        margin: parseFloat(cs.getPropertyValue('--margin')) || 0,
      }
      setMetrics((prev) =>
        prev &&
        prev.width === next.width &&
        prev.columns === next.columns &&
        prev.margin === next.margin &&
        prev.gutter === next.gutter
          ? prev
          : next,
      )
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(card)
    return () => ro.disconnect()
  }, [spacing])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // While Agentation is open its own single-key shortcuts win.
      if (feedback.active) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      const key = e.key.toLowerCase()
      if (key === 'escape' && openId) closeStory()
      else if (key === 'g') toggle('grid')
      else if (key === 's') toggle('spacing')
      else if (key === 't') toggle('type')
      else if (key === 'w') cycleView()
      else if (DEV && key === 'l') toggleLoading()
      else if (DEV && key === 'd') cycleDataset()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openId, closeStory, toggle, feedback.active, toggleLoading, cycleDataset, cycleView])

  // Anything that moves or restyles the card's contents re-measures overlays.
  const layoutKey = `${themeId}:${dataset.id}:${loading}:${openId ?? ''}:${metrics?.width ?? 0}:${JSON.stringify(spacing)}:${copy.version}`
  // Spacing changes are set on the card, so they hold at every width.
  const cardStyle = Object.fromEntries(
    Object.entries(spacing).map(([token, v]) => [token, `${v}px`]),
  ) as CSSProperties
  if (size.h !== null) cardStyle.height = size.h

  return (
    <main className="workspace">
      <div
        ref={frameRef}
        className="frame"
        data-sized={size.w !== null || size.h !== null ? '' : undefined}
        style={size.w !== null ? { width: size.w } : undefined}
      >
        {overlays.grid && metrics && (
          <p className="readout" aria-live="polite">
            <span>{metrics.width} wide</span>
            <span>{metrics.columns} columns</span>
            <span>{metrics.gutter} gutter</span>
            <span>{metrics.margin} margin</span>
          </p>
        )}

        <section
          ref={cardRef}
          className="card"
          aria-label="Portfolio"
          data-ink={theme.ink}
          data-reading={open ? '' : undefined}
          data-type-on={overlays.type ? '' : undefined}
          style={cardStyle}
        >
          <CopyProvider value={copy}>
          <Skeleton loading={loading} label="Loading portfolio">
            <Sheet content={content} hidden={!!open} flyId={open ? null : flyId} onOpen={openStory} />
          </Skeleton>

          {open && (
            <Reader
              key={open.id}
              story={open}
              next={nextStories(stories, open.id)}
              onOpen={openStory}
              onClose={closeStory}
            />
          )}
          </CopyProvider>

          {overlays.grid && <GridOverlay />}
          {overlays.type && <div className="baseline" aria-hidden="true" />}
        </section>

        <Resizer frameRef={frameRef} size={size} onSize={setSize} />

        {overlays.spacing && (
          <SpacingOverlay cardRef={cardRef} layoutKey={layoutKey} overrides={spacing} onChange={changeSpacing} />
        )}
      </div>

      {overlays.type && <TypePanel cardRef={cardRef} layoutKey={layoutKey} />}

      <Dock
        overlays={overlays}
        onToggle={toggle}
        themes={THEMES}
        themeId={themeId}
        onTheme={setThemeId}
        feedback={DEV ? feedback : undefined}
        testing={
          DEV
            ? { loading, onLoading: toggleLoading, datasets: DATASETS, datasetId: dataset.id, onDataset: setDataset }
            : undefined
        }
        settings={{
          spacingChanged: Object.keys(spacing).length > 0,
          onResetSpacing: () => setSpacing({}),
          textEdits: Object.keys(copy.text).length,
          onResetText: copy.reset,
          onApplyText: DEV ? copy.apply : undefined,
          sizeChanged: size.w !== null || size.h !== null,
          onResetSize: () => setSize({ w: null, h: null }),
        }}
      />

      {DEV && <FeedbackTool />}
    </main>
  )
}

function nextStories(stories: Story[], id: string): Story[] {
  const i = stories.findIndex((s) => s.id === id)
  return [1, 2, 3].map((n) => stories[(i + n) % stories.length])
}

function Sheet({
  content,
  hidden,
  flyId,
  onOpen,
}: {
  content: Content
  hidden: boolean
  flyId: string | null
  onOpen: (id: string) => void
}) {
  return (
    <div className="sheet" data-view data-pad="--margin" data-gap="y:--space-section" inert={hidden}>
      <div className="top" data-gap="x:--gutter:--space-section">
        {content.lead && (
          <StoryItem story={content.lead} variant="lead" fly={flyId === content.lead.id} onOpen={onOpen} />
        )}
        <div className="briefs">
          <div className="briefs-scroll" data-gap="y:--space-item" data-clip>
            {content.briefs.map((s) => (
              <StoryItem key={s.id} story={s} variant="thumb" fly={flyId === s.id} onOpen={onOpen} />
            ))}
          </div>
        </div>
      </div>
      <div className="shelf" data-gap="x:--gutter" data-clip>
        {content.shelf.map((s) => (
          <StoryItem key={s.id} story={s} variant="shelf" fly={flyId === s.id} onOpen={onOpen} />
        ))}
      </div>
    </div>
  )
}

function StoryItem({
  story,
  variant,
  fly,
  onOpen,
}: {
  story: Story
  variant: 'lead' | 'thumb' | 'shelf'
  fly: boolean
  onOpen: (id: string) => void
}) {
  const Title = variant === 'lead' ? 'h1' : 'h2'
  const editable = useCopyEditable()
  const title = <Copy id={`${story.id}:title`} value={story.title} />
  return (
    <article className="story" data-variant={variant} data-gap={variant === 'thumb' ? 'x:--space-item' : 'y:--space-item'}>
      <div className="media" style={fly ? FLY : undefined} />
      <div className="copy" data-gap="y:--space-text">
        <p className="label" data-type="Label">
          <Copy id={`${story.id}:section`} value={story.section} />
        </p>
        <Title className="title" data-type={variant === 'lead' ? 'Lead title' : 'Title'}>
          {/* In Type mode the title is text to edit, not a link to follow. */}
          {editable ? (
            title
          ) : (
            <button type="button" className="hit" onClick={() => onOpen(story.id)}>
              {title}
            </button>
          )}
        </Title>
        <p className="summary" data-type="Summary">
          <Copy id={`${story.id}:summary`} value={story.summary} />
        </p>
      </div>
    </article>
  )
}

function Reader({
  story,
  next,
  onOpen,
  onClose,
}: {
  story: Story
  next: Story[]
  onOpen: (id: string) => void
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const title = useCopyText(`${story.id}:title`, story.title)

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <article className="reader" aria-label={title}>
      <button ref={closeRef} type="button" className="reader-close" onClick={onClose} aria-label="Back to overview">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div className="reader-inner" data-view data-pad="--margin" data-gap="y:--space-section">
        <div className="media reader-hero" style={FLY} />

        <div className="reader-columns" data-gap="x:--gutter:--space-section">
          <div className="reader-copy" data-gap="y:--space-section">
            <header className="reader-head" data-gap="y:--space-head">
              <p className="label" data-type="Label">
                <Copy id={`${story.id}:section`} value={story.section} />
              </p>
              <h1 className="reader-title" data-type="Reader title">
                <Copy id={`${story.id}:title`} value={story.title} />
              </h1>
              <p className="reader-standfirst" data-type="Standfirst">
                <Copy id={`${story.id}:standfirst`} value={story.standfirst} />
              </p>
            </header>
            <div className="reader-body" data-gap="y:--space-item">
              {story.body.map((p, i) => (
                <p key={i} className="reader-paragraph" data-type="Body">
                  <Copy id={`${story.id}:body:${i}`} value={p} lines />
                </p>
              ))}
            </div>
          </div>

          <aside className="reader-next" aria-label="Up next" data-gap="y:--space-item">
            {next.map((s) => (
              <StoryItem key={s.id} story={s} variant="thumb" fly={false} onOpen={onOpen} />
            ))}
          </aside>
        </div>
      </div>
    </article>
  )
}
