"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { expectHistoryPage } from "@/lib/terminal/navigation"
import { arrive, settle, watchPhotos } from "@/lib/terminal/wipe"
import { PhotoZoom } from "./photo-zoom"
import { Search, type SearchHandle } from "./search"
import { ThemeColor, useThemeSwitch } from "./theme"

const TerminalContext = createContext<{ openMenu: () => void } | null>(null)

/** The menu and its search, photo zoom, keyboard shortcuts and the page wipe, shared by every page. */
export function Terminal({ children }: { children: ReactNode }) {
  const search = useRef<SearchHandle>(null)
  const [zoomed, setZoomed] = useState(false)
  const { change, flip } = useThemeSwitch()

  const openSearch = useCallback(() => search.current?.open(), [])
  // Without a mouse, the list comes first and the keyboard stays down until the field is tapped.
  const openMenu = useCallback(() => search.current?.open({ typing: matchMedia("(hover: hover)").matches }), [])
  const value = useMemo(() => ({ openMenu }), [openMenu])

  useEffect(() => watchPhotos(), [])

  useEffect(() => {
    addEventListener("popstate", expectHistoryPage)
    return () => removeEventListener("popstate", expectHistoryPage)
  }, [])

  useEffect(() => {
    // Phones resize as the address bar hides, so only a new width starts the photos over.
    let width = innerWidth
    let timer: ReturnType<typeof setTimeout>
    const handleResize = () => {
      if (innerWidth === width) return
      width = innerWidth
      settle()
      clearTimeout(timer)
      timer = setTimeout(() => arrive("quiet"), 120)
    }
    addEventListener("resize", handleResize)
    return () => {
      clearTimeout(timer)
      removeEventListener("resize", handleResize)
    }
  }, [])

  useEffect(() => {
    if (zoomed) return
    const handleKey = (event: KeyboardEvent) => {
      const { key, metaKey, ctrlKey, altKey, repeat, target } = event
      if (search.current?.isOpen()) return
      const command = metaKey || ctrlKey
      if (key.toLowerCase() === "k" && command) {
        event.preventDefault()
        openSearch()
        return
      }
      const typing = target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")
      if (command || altKey || repeat || typing) return
      if (key === "/") {
        event.preventDefault()
        openSearch()
      } else if (key === "d") {
        flip()
      }
    }
    addEventListener("keydown", handleKey)
    return () => removeEventListener("keydown", handleKey)
  }, [flip, openSearch, zoomed])

  return (
    <TerminalContext value={value}>
      {children}
      <Search ref={search} onTheme={change} />
      <PhotoZoom onChange={setZoomed} />
      <ThemeColor />
    </TerminalContext>
  )
}

export function MenuButton() {
  const terminal = useContext(TerminalContext)
  return (
    <button
      type="button"
      className="menu"
      aria-haspopup="dialog"
      onClick={(event) => {
        // Safari doesn't focus a clicked button, and closing the menu returns to whatever had focus.
        event.currentTarget.focus({ preventScroll: true })
        terminal?.openMenu()
      }}
      data-no-markdown
    >
      <kbd aria-hidden="true">[/] </kbd>menu
    </button>
  )
}
