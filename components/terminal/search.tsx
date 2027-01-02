"use client"

import { usePathname, useRouter } from "next/navigation"
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react"
import { flushSync } from "react-dom"
import { findEntries, PAGES, STATIC_ENTRIES, type SearchEntry } from "@/lib/terminal/search-index"
import { expectQuietPage } from "@/lib/terminal/navigation"
import { arrive, pauseWipes } from "@/lib/terminal/wipe"
import { Leader, roomFor } from "./row"
import type { ThemeChoice } from "./theme"

export interface SearchHandle {
  /** Set typing to false to leave the field alone, so phones show the list and not the keyboard. */
  open: (options?: { typing?: boolean }) => void
  isOpen: () => boolean
}

interface SearchProps {
  ref: Ref<SearchHandle>
  onTheme: (theme: ThemeChoice) => void
}

const DURATION = 620
/** Up to here the cursor climbs and erases the page a line at a time. */
const ERASED = 0.55
/** From here the prompt is typed out and the list prints below it, a line at a time. In between, only the cursor is on screen. */
const TYPING = 0.7
const WORD = "go to"

const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const getMain = () => document.querySelector<HTMLElement>("main")

/**
 * Progress runs from 0 (the page) to 1 (a prompt with a list of pages) and back, so Esc can turn it around at any point.
 */
export function Search({ ref, onTheme }: SearchProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [entries, setEntries] = useState<SearchEntry[]>(STATIC_ENTRIES)
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState(0)
  const [open, setOpen] = useState(false)

  const dialog = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const cursor = useRef<HTMLSpanElement>(null)
  const word = useRef<HTMLSpanElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const exit = useRef<HTMLButtonElement>(null)

  const progress = useRef(0)
  const target = useRef(0)
  const raf = useRef(0)
  const lastFrame = useRef(0)
  const lines = useRef({ bottom: 0, mainBottom: 0, top: 0, height: 30 })
  const returnTo = useRef<HTMLElement | null>(null)
  const leaving = useRef(false)
  const fetched = useRef(false)

  const trimmed = query.trim()
  const hits = useMemo(() => (trimmed ? findEntries(entries, trimmed) : PAGES), [entries, trimmed])

  const measure = useCallback(() => {
    const main = getMain()
    if (!main) return
    const top = parseFloat(getComputedStyle(main).paddingTop)
    const box = main.getBoundingClientRect()
    lines.current = {
      top,
      height: parseFloat(getComputedStyle(document.body).lineHeight),
      bottom: Math.min(innerHeight, box.bottom - top),
      mainBottom: box.bottom,
    }
  }, [])

  const placeCursor = useCallback(() => {
    const field = input.current
    if (!field || !cursor.current) return
    const characters = WORD.length + 1 + (field.selectionStart ?? field.value.length)
    cursor.current.style.transform = `translateX(${characters}ch)`
  }, [])

  const draw = useCallback(() => {
    const main = getMain()
    const value = progress.current
    const { bottom, mainBottom, top, height } = lines.current
    const climbed = Math.min(1, value / ERASED)
    const edge = bottom - Math.floor(climbed * Math.ceil(bottom / height)) * height
    if (main) {
      main.style.visibility = value >= ERASED ? "hidden" : ""
      main.style.clipPath = value && value < ERASED ? `inset(0 -4ch ${Math.max(0, mainBottom - edge)}px -4ch)` : ""
    }
    const printed = Math.max(0, value - TYPING) / (1 - TYPING)
    const typed = Math.floor(printed * WORD.length + 0.001)
    const rows = [...(list.current?.children ?? [])] as HTMLElement[]
    const shown = Math.floor(printed * rows.length + 0.001)
    rows.forEach((row, index) => {
      row.style.visibility = index < shown ? "" : "hidden"
    })
    if (word.current) word.current.style.width = `${typed}ch`
    if (cursor.current) {
      cursor.current.style.transform = `translate(${typed}ch, ${value < ERASED ? Math.max(0, edge - top) : 0}px)`
      cursor.current.classList.toggle("idle", value === 1)
    }
    dialog.current?.classList.toggle("ready", value === 1)
    if (value === 1) placeCursor()
    if (value === 0 && target.current === 0) {
      document.documentElement.classList.remove("searching")
      if (main) main.inert = false
      setOpen(false)
      setQuery("")
      if (returnTo.current?.isConnected) returnTo.current.focus({ preventScroll: true })
      returnTo.current = null
      pauseWipes(false)
      arrive("quiet")
    }
  }, [placeCursor])

  const go = useCallback(
    (to: 0 | 1, immediately = false) => {
      target.current = to
      if (immediately || prefersStill()) {
        cancelAnimationFrame(raf.current)
        raf.current = 0
        progress.current = to
        draw()
        return
      }
      if (raf.current) return
      lastFrame.current = 0
      const run = (now: number) => {
        const elapsed = lastFrame.current ? Math.min(50, now - lastFrame.current) : 16
        lastFrame.current = now
        progress.current = target.current
          ? Math.min(1, progress.current + elapsed / DURATION)
          : Math.max(0, progress.current - elapsed / (DURATION * 0.7))
        raf.current = progress.current === target.current ? 0 : requestAnimationFrame(run)
        draw()
      }
      raf.current = requestAnimationFrame(run)
    },
    [draw]
  )

  const loadEntries = useCallback(async () => {
    if (fetched.current) return
    fetched.current = true
    try {
      const response = await fetch("/api/search")
      if (!response.ok) throw new Error(`Search index returned ${response.status}`)
      const { entries: more } = (await response.json()) as { entries: SearchEntry[] }
      setEntries([...STATIC_ENTRIES, ...more])
    } catch {
      // Pages and projects still work. Try again the next time search opens.
      fetched.current = false
    }
  }, [])

  const close = useCallback(() => {
    if (!target.current) return
    input.current?.blur()
    go(0)
  }, [go])

  useImperativeHandle(
    ref,
    () => ({
      isOpen: () => target.current === 1 || progress.current > 0,
      open: ({ typing = true } = {}) => {
        if (target.current) return
        void loadEntries()
        for (const { href } of PAGES) router.prefetch(href)
        pauseWipes(true)
        if (!progress.current) {
          measure()
          const focused = document.activeElement
          returnTo.current = focused instanceof HTMLElement && focused.closest("main") ? focused : null
        }
        // The field can't take focus until this has reached the page.
        flushSync(() => {
          setOpen(true)
          // Start on a page that isn't this one, so Enter always goes somewhere.
          if (!progress.current) setSelected(PAGES.findIndex(({ href }) => href !== pathname))
        })
        document.documentElement.classList.add("searching")
        const main = getMain()
        if (main) main.inert = true
        // Phones only raise the keyboard if the field is focused within the tap itself.
        const focus = typing ? input.current : dialog.current
        focus?.focus({ preventScroll: true })
        go(1)
      },
    }),
    [go, loadEntries, measure, pathname, router]
  )

  // A result was opened, or Back was pressed: the new page is in place, so reveal it.
  useLayoutEffect(() => {
    if (!target.current && !progress.current) return
    const main = getMain()
    if (main) main.inert = true
    returnTo.current = null
    if (leaving.current) {
      leaving.current = false
      scrollTo(0, 0)
      measure()
      draw()
      close()
    } else {
      target.current = 0
      progress.current = 0
      cancelAnimationFrame(raf.current)
      raf.current = 0
      draw()
    }
  }, [close, draw, measure, pathname])

  useEffect(() => {
    const handleSelection = () => {
      if (progress.current === 1 && document.activeElement === input.current) placeCursor()
    }
    const handleResize = () => {
      if (!progress.current) return
      const main = getMain()
      if (main) main.style.clipPath = ""
      measure()
      draw()
    }
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || !target.current) return
      event.preventDefault()
      close()
    }
    document.addEventListener("selectionchange", handleSelection)
    addEventListener("resize", handleResize)
    addEventListener("keydown", handleEscape)
    return () => {
      document.removeEventListener("selectionchange", handleSelection)
      removeEventListener("resize", handleResize)
      removeEventListener("keydown", handleEscape)
    }
  }, [close, draw, measure, placeCursor])

  useLayoutEffect(() => {
    if (progress.current === 1) placeCursor()
  }, [placeCursor, query])

  function pick(entry: SearchEntry | undefined) {
    if (!entry) return
    const { href } = entry
    if (href === "theme:dark" || href === "theme:light" || href === "theme:system") {
      onTheme(href.slice("theme:".length) as ThemeChoice)
      close()
    } else if (href === pathname) {
      close()
    } else if (href.startsWith("/") && !href.endsWith(".pdf")) {
      leaving.current = true
      expectQuietPage()
      router.push(href)
    } else if (href.startsWith("mailto:")) {
      window.location.href = href
    } else {
      window.open(href, "_blank", "noopener,noreferrer")
    }
  }

  function handleInputKey(event: KeyboardEvent<HTMLInputElement>) {
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && hits.length) {
      event.preventDefault()
      setSelected((selected + (event.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length)
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault()
      pick(hits[selected])
    } else if (event.key === "Tab") {
      event.preventDefault()
      exit.current?.focus()
    }
  }

  return (
    <div
      ref={dialog}
      className="search"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      tabIndex={-1}
      inert={!open}
      data-no-markdown
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div>
        <div className="search-line" onClick={() => input.current?.focus()}>
          <span ref={word} className="search-word" aria-hidden="true">
            {WORD}
          </span>
          <input
            ref={input}
            type="text"
            placeholder="type to search"
            maxLength={22}
            role="combobox"
            aria-label="Search the site"
            aria-expanded={hits.length > 0}
            aria-controls="search-results"
            aria-activedescendant={hits.length ? `search-result-${selected}` : undefined}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            value={query}
            onChange={(event) => {
              // Typing before the transition is over skips to the end of it.
              if (progress.current < 1) go(1, true)
              setQuery(event.target.value)
              setSelected(0)
            }}
            onKeyDown={handleInputKey}
          />
          <span ref={cursor} className="search-cursor" aria-hidden="true">
            _
          </span>
          <button
            ref={exit}
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              close()
            }}
            onKeyDown={(event) => {
              if (event.key !== "Tab") return
              event.preventDefault()
              input.current?.focus()
            }}
          >
            <kbd aria-hidden="true">[esc] </kbd>exit<span className="sr-only"> menu</span>
          </button>
        </div>
        <div ref={list} className="search-results" id="search-results" role="listbox" aria-label={trimmed ? "Results" : "Pages"}>
          {hits.map((entry, index) => {
            const here = !trimmed && entry.href === pathname
            const detail = here ? "here" : (!trimmed && PAGES[index]?.about) || entry.kind
            return (
              <a
                key={`${entry.kind}-${entry.title}-${entry.href}`}
                id={`search-result-${index}`}
                role="option"
                aria-selected={index === selected}
                aria-current={here ? "page" : undefined}
                // A real address, so it can also be opened in a new tab. The arrow keys move through the list, not Tab.
                href={entry.href.startsWith("theme:") ? undefined : entry.href}
                tabIndex={-1}
                className="row"
                style={roomFor(detail)}
                onPointerMove={() => setSelected(index)}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                  event.preventDefault()
                  pick(entry)
                }}
              >
                <span className="name">
                  <span className="hit">{entry.title}</span>
                </span>{" "}
                <Leader>{detail}</Leader>
              </a>
            )
          })}
        </div>
        {trimmed && !hits.length && <p className="search-empty">Nothing for &quot;{trimmed}&quot;.</p>}
        <p className="sr-only" role="status">
          {trimmed ? (hits.length ? `${hits.length} results` : "No results") : ""}
        </p>
      </div>
    </div>
  )
}
