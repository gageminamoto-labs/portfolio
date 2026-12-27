"use client"

import { usePathname } from "next/navigation"
import { useCallback, useEffect, useRef } from "react"
import { isReady, uncover } from "@/lib/terminal/wipe"

interface OpenPhoto {
  source: HTMLImageElement
  button: HTMLElement
  photo: HTMLImageElement
  left: number
  top: number
  width: number
  x: number
  y: number
  /** How far it can be dragged each way. */
  maxX: number
  maxY: number
  closing: boolean
  timer?: ReturnType<typeof setTimeout>
}

const CLOSE_MS = 230

/**
 * Opens a photo from its place in the article. It can be turned around part way. On a phone, where fitting the screen
 * gains nothing, it opens larger than the screen and you drag to look around.
 */
export function PhotoZoom({ onChange }: { onChange: (open: boolean) => void }) {
  const pathname = usePathname()
  const dialog = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const current = useRef<OpenPhoto | null>(null)
  const drag = useRef<{ x: number; y: number; startX: number; startY: number; moved: boolean } | null>(null)

  const inPlace = (open: OpenPhoto) => {
    const box = open.source.getBoundingClientRect()
    return `translate(${box.left - open.left}px, ${box.top - open.top}px) scale(${box.width / open.width})`
  }

  const finish = useCallback(() => {
    const open = current.current
    if (!open) return
    current.current = null
    drag.current = null
    clearTimeout(open.timer)
    open.photo.remove()
    open.source.style.visibility = ""
    if (dialog.current) {
      dialog.current.hidden = true
      dialog.current.className = "zoom"
    }
    document.documentElement.classList.remove("zooming")
    const main = document.querySelector<HTMLElement>("main")
    if (main) main.inert = false
    if (open.button.isConnected) open.button.focus({ preventScroll: true })
    onChange(false)
  }, [onChange])

  const close = useCallback(() => {
    const open = current.current
    if (!open || open.closing) return
    open.closing = true
    dialog.current?.classList.remove("open", "dragging")
    dialog.current?.classList.add("closing")
    open.photo.style.transform = inPlace(open)
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    open.timer = setTimeout(finish, still ? 0 : CLOSE_MS)
  }, [finish])

  const reopen = useCallback(() => {
    const open = current.current
    if (!open?.closing) return
    open.closing = false
    clearTimeout(open.timer)
    dialog.current?.classList.remove("closing")
    dialog.current?.classList.add("open")
    open.x = 0
    open.y = 0
    open.photo.style.transform = ""
  }, [])

  const openPhoto = useCallback(
    async (button: HTMLElement) => {
      const source = [...button.querySelectorAll<HTMLImageElement>("img[data-photo]")].find((image) => image.offsetWidth)
      const element = dialog.current
      if (!source || !element || current.current || !isReady(source)) return
      uncover(source)

      const screenWidth = document.documentElement.clientWidth
      const screenHeight = innerHeight
      const box = source.getBoundingClientRect()
      const ratio = box.width / box.height
      const natural = Number(source.getAttribute("width")) || source.naturalWidth
      const margin = screenWidth > 640 ? 72 : 0
      let width = Math.min(screenWidth - margin * (2 / 3), (screenHeight - margin * 2) * ratio, Math.max(box.width, natural))
      if (width < box.width * 1.25) width = Math.max(box.width, Math.min(natural, box.width * 2.4))
      const height = width / ratio

      const photo = new Image()
      photo.src = source.currentSrc || source.src
      photo.alt = source.alt
      photo.draggable = false
      const open: OpenPhoto = {
        source,
        button,
        photo,
        width,
        left: (screenWidth - width) / 2,
        top: (screenHeight - height) / 2,
        x: 0,
        y: 0,
        maxX: Math.max(0, (width - screenWidth) / 2),
        maxY: Math.max(0, (height - screenHeight) / 2),
        closing: false,
      }
      current.current = open
      photo.style.cssText = `left:${open.left}px;top:${open.top}px;width:${width}px;height:${height}px`
      photo.style.transform = inPlace(open)
      element.className = open.maxX || open.maxY ? "zoom pannable" : "zoom"
      element.hidden = false
      element.firstElementChild?.after(photo)
      document.documentElement.classList.add("zooming")
      const main = document.querySelector<HTMLElement>("main")
      if (main) main.inert = true
      onChange(true)

      await photo.decode().catch(() => {})
      if (current.current !== open || open.closing) return
      source.style.visibility = "hidden"
      photo.getBoundingClientRect() // start from the photo's place, not the end
      element.classList.add("open")
      photo.style.transform = ""
      closeButton.current?.focus({ preventScroll: true })

      // Swap in the sharper file once it is ready.
      const { full } = source.dataset
      if (!full) return
      const sharp = new Image()
      sharp.src = full
      await sharp.decode().catch(() => {})
      if (sharp.naturalWidth && current.current === open) photo.src = full
    },
    [onChange]
  )

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-zoom]") : null
      if (button) void openPhoto(button)
    }
    const handleKey = (event: KeyboardEvent) => {
      if (!current.current || event.metaKey || event.ctrlKey || event.altKey) return
      event.stopPropagation()
      if (["Escape", "Enter", " "].includes(event.key)) {
        event.preventDefault()
        close()
      } else if (event.key === "Tab") {
        event.preventDefault()
      }
    }
    const handleResize = () => finish()
    document.addEventListener("click", handleClick)
    addEventListener("keydown", handleKey, true)
    addEventListener("resize", handleResize)
    return () => {
      document.removeEventListener("click", handleClick)
      removeEventListener("keydown", handleKey, true)
      removeEventListener("resize", handleResize)
    }
  }, [close, finish, openPhoto])

  // Leaving the page closes it.
  useEffect(() => finish, [finish, pathname])

  return (
    <div
      ref={dialog}
      className="zoom"
      role="dialog"
      aria-modal="true"
      aria-label="Enlarged image"
      hidden
      data-no-markdown
      onWheel={close}
      onPointerDown={(event) => {
        const open = current.current
        if (!open || open.closing) return
        drag.current = {
          x: event.clientX - open.x,
          y: event.clientY - open.y,
          startX: event.clientX,
          startY: event.clientY,
          moved: false,
        }
      }}
      onPointerMove={(event) => {
        const open = current.current
        const start = drag.current
        if (!open || !start || open.closing) return
        if (!start.moved) {
          if (Math.hypot(event.clientX - start.startX, event.clientY - start.startY) < 6) return
          start.moved = true
          if (open.maxX || open.maxY) {
            event.currentTarget.setPointerCapture(event.pointerId)
            event.currentTarget.classList.add("dragging")
          }
        }
        if (!open.maxX && !open.maxY) return
        open.x = Math.max(-open.maxX, Math.min(open.maxX, event.clientX - start.x))
        open.y = Math.max(-open.maxY, Math.min(open.maxY, event.clientY - start.y))
        open.photo.style.transform = `translate(${open.x}px, ${open.y}px)`
      }}
      onPointerCancel={(event) => {
        drag.current = null
        event.currentTarget.classList.remove("dragging")
      }}
      onClick={(event) => {
        const moved = drag.current?.moved
        drag.current = null
        event.currentTarget.classList.remove("dragging")
        if (moved) return
        if (current.current?.closing) reopen()
        else close()
      }}
    >
      <div className="zoom-background" />
      <button ref={closeButton} type="button">
        <kbd aria-hidden="true">[esc] </kbd>close<span className="sr-only"> image</span>
      </button>
    </div>
  )
}
