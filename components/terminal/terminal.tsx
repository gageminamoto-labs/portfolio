"use client"

import { usePathname } from "next/navigation"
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
import { expectQuietPage } from "@/lib/terminal/navigation"
import { arrive, settle, watchPhotos } from "@/lib/terminal/wipe"
import { PhotoZoom } from "./photo-zoom"
import { Search, type SearchHandle } from "./search"
import { ThemeColor, useThemeSwitch } from "./theme"

const TerminalContext = createContext<{ openSearch: () => void } | null>(null)

/** Search, photo zoom, keyboard shortcuts and the page wipe, shared by every page. */
export function Terminal({ children }: { children: ReactNode }) {
  const search = useRef<SearchHandle>(null)
  const [zoomed, setZoomed] = useState(false)
  const pathname = usePathname()
  const { change, flip } = useThemeSwitch()

  const openSearch = useCallback(() => search.current?.open(), [])
  const value = useMemo(() => ({ openSearch }), [openSearch])

  useEffect(() => watchPhotos(), [])

  useEffect(() => {
    addEventListener("popstate", expectQuietPage)
    return () => removeEventListener("popstate", expectQuietPage)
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
      timer = setTimeout(() => arrive(pathname, "quiet"), 120)
    }
    addEventListener("resize", handleResize)
    return () => {
      clearTimeout(timer)
      removeEventListener("resize", handleResize)
    }
  }, [pathname])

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

export function SearchButton() {
  const terminal = useContext(TerminalContext)
  return (
    <button type="button" onClick={terminal?.openSearch} data-no-markdown>
      <kbd aria-hidden="true">[/] </kbd>search
    </button>
  )
}
