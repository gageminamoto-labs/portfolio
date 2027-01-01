/**
 * The page transition and image loader. One dithered edge travels down the page: dots lead, in the text's ink and
 * each photo's own colors, and the real page follows a fixed distance behind. Photos further down wipe in as they are
 * reached. If a photo isn't ready when its edge should start, its dots stay up until it is.
 *
 * It only draws on canvases laid over the page, so it never changes the markup React owns.
 */

import type { Navigation } from "./navigation"

/** Moving between pages. The first load is slower, and lives in globals.css (see "uncover"). */
const PAGE_SECONDS = 0.3
const IMAGE_SECONDS = 1
/** Size of one dot, in CSS pixels. */
const CELL = 3
/** Height of the dithered edge, and how far the page follows behind the dots, in cells. */
const BAND = 36
const LAG = 48
const MAX_TRIES = 4

type Preview = { width: number; height: number; rgb: Uint8Array }

interface Wipe {
  canvas: HTMLCanvasElement
  context: CanvasRenderingContext2D
  frame: ImageData
  pixels: Uint32Array
  dots: Uint32Array
  columns: number
  rows: number
  /** Position on the page, in CSS pixels. */
  top: number
  height: number
  /** First row the edge starts from. */
  firstRow: number
  image: HTMLImageElement | null
  background: number
  /** The photo wasn't ready in time, so its dots are waiting for it. */
  late: boolean
  inkTime: number
  photoTime: number
  held: number
  drawnAt: number
  retryButton: HTMLButtonElement | null
}

const wipes = new Set<Wipe>()
const imagesSeen = new Set<string>()
/** Photos already downloaded. Holding on to them means a repeat appears at once. */
const loaded = new Map<string, HTMLImageElement>()
const failures = new Map<HTMLImageElement, number>()
const previews = new Map<string, Preview>()
let watcher: IntersectionObserver | null = null
let raf = 0
let lastFrame = 0
let paused = false

/** An 8 by 8 ordered dither, 0 to 1. */
export const BAYER = (() => {
  let matrix = [[0]]
  while (matrix.length < 8) {
    const size = matrix.length
    const previous = matrix
    matrix = Array.from({ length: size * 2 }, (_, y) =>
      Array.from({ length: size * 2 }, (_, x) => {
        const quadrant = [[0, 2], [3, 1]][y >= size ? 1 : 0][x >= size ? 1 : 0]
        return 4 * previous[y % size][x % size] + quadrant
      })
    )
  }
  return matrix.map((row) => row.map((value) => (value + 0.5) / 64))
})()

const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches
const getMain = () => document.querySelector<HTMLElement>("main")
const photosIn = (root: ParentNode) => [...root.querySelectorAll<HTMLImageElement>("img[data-photo]")]
const idOf = (image: HTMLImageElement) => image.dataset.photo ?? image.src
const smooth = (t: number) => t - Math.sin(2 * Math.PI * t) / (4 * Math.PI)
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export function isReady(image: HTMLImageElement): boolean {
  if (loaded.has(idOf(image))) return true
  if (!image.complete || !image.naturalWidth) return false
  loaded.set(idOf(image), image)
  return true
}

function parseColor(color: string): number {
  const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? []).map(Number)
  return ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0
}

function getPreview(image: HTMLImageElement): Preview | null {
  const { preview, previewWidth } = image.dataset
  if (!preview || !previewWidth) return null
  const cached = previews.get(idOf(image))
  if (cached) return cached
  const rgb = Uint8Array.from(atob(preview), (character) => character.charCodeAt(0))
  const width = Number(previewWidth)
  const result = { width, height: rgb.length / 3 / width, rgb }
  previews.set(idOf(image), result)
  return result
}

/** Draws a photo's preview in 27 colors, dithered between them. */
function drawPhotoDots(dots: Uint32Array, columns: number, rows: number, box: DOMRect, left: number, top: number, preview: Preview) {
  const width = Math.round(box.width / CELL)
  const height = Math.round(box.height / CELL)
  for (let y = Math.max(0, -top); y < height && top + y < rows; y++) {
    const v = clamp(((y + 0.5) / height) * preview.height - 0.5, 0, preview.height - 1)
    const y0 = Math.floor(v)
    const y1 = Math.min(preview.height - 1, y0 + 1)
    const fy = v - y0
    for (let x = 0; x < width && left + x < columns; x++) {
      const u = clamp(((x + 0.5) / width) * preview.width - 0.5, 0, preview.width - 1)
      const x0 = Math.floor(u)
      const x1 = Math.min(preview.width - 1, x0 + 1)
      const fx = u - x0
      const threshold = BAYER[y & 7][x & 7]
      let color = 0xff000000
      for (let channel = 0; channel < 3; channel++) {
        const at = (px: number, py: number) => preview.rgb[(py * preview.width + px) * 3 + channel]
        const value = (at(x0, y0) * (1 - fx) + at(x1, y0) * fx) * (1 - fy) + (at(x0, y1) * (1 - fx) + at(x1, y1) * fx) * fy
        const level = value / 127.5
        const step = Math.min(2, Math.floor(level) + (level % 1 > threshold ? 1 : 0))
        color |= Math.round(step * 127.5) << (channel * 8)
      }
      dots[(top + y) * columns + left + x] = color >>> 0
    }
  }
}

/** Draws every line of text from the top of the screen down as a row of dots, with gaps so it reads as words. */
function drawTextDots(dots: Uint32Array, columns: number, rows: number, main: HTMLElement) {
  const range = document.createRange()
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement
    if (!element) continue
    const leader = element.dataset.leader !== undefined
    range.selectNodeContents(leader ? element : node)
    const rects = leader ? [element.getBoundingClientRect()] : [...range.getClientRects()]
    // On phones the dots run on underneath the detail, which hides the rest of them.
    const end = (leader && element.nextElementSibling?.getBoundingClientRect().left) || Infinity
    if (!rects.length || !rects[0].width) continue
    if (rects[0].top > rows * CELL) break
    const ink = parseColor(getComputedStyle(element).color)
    for (const rect of rects) {
      const middle = Math.round((rect.top + rect.height / 2) / CELL)
      const left = Math.max(0, Math.round(rect.left / CELL))
      const right = Math.min(columns, Math.round(Math.min(rect.right, end) / CELL))
      for (let x = left; x < right; x++) {
        if (leader) {
          if ((x - left) % 4 === 1 && middle + 1 < rows) dots[(middle + 1) * columns + x] = ink
          continue
        }
        const letter = (x - left) >> 2
        if ((Math.sin(letter * 127.1 + middle * 311.7) * 43758.5) % 1 > 0.75 || (x - left) % 4 === 3) continue
        for (let y = Math.max(0, middle - 3); y < Math.min(rows, middle + 3); y++) {
          if (BAYER[y & 7][x & 7] < 0.55) dots[y * columns + x] = ink
        }
      }
    }
  }
}

const inkEdge = (wipe: Wipe) => wipe.firstRow + smooth(wipe.inkTime) * (wipe.rows - wipe.firstRow + BAND + LAG)
const photoEdge = (wipe: Wipe) =>
  wipe.late ? (wipe.photoTime ? smooth(wipe.photoTime) * (wipe.rows + BAND) : 0) : inkEdge(wipe) - LAG

function paint(wipe: Wipe) {
  const { columns, rows, pixels, dots, background, firstRow } = wipe
  const ink = inkEdge(wipe)
  const photo = photoEdge(wipe)
  // While waiting, a soft gap drifts down the dots.
  const waiting = wipe.held > 0.4 && !wipe.photoTime && !wipe.retryButton && !prefersStill()
  const glow = waiting ? (((wipe.held - 0.4) * 70) % (rows + 2 * BAND)) - BAND : -1000
  for (let y = 0, i = 0; y < rows; y++) {
    const inkAmount = (ink - y) / BAND
    const photoAmount = (photo - y) / BAND
    if (y < firstRow || photoAmount >= 1) {
      pixels.fill(0, i, (i += columns))
      continue
    }
    if (inkAmount <= 0) {
      pixels.fill(background, i, (i += columns))
      continue
    }
    const thresholds = BAYER[(y >> 1) & 7]
    const gap = 0.6 * (1 - Math.abs(y - glow) / BAND)
    for (let x = 0; x < columns; x++, i++) {
      const threshold = thresholds[(x >> 1) & 7]
      pixels[i] = photoAmount > threshold ? 0 : (inkAmount > threshold && gap <= threshold && dots[i]) || background
    }
  }
  wipe.context.putImageData(wipe.frame, 0, 0)
}

function remove(wipe: Wipe) {
  wipe.canvas.remove()
  wipe.retryButton?.remove()
  wipes.delete(wipe)
}

function request(image: HTMLImageElement) {
  // Setting the same address again makes the browser retry it.
  if (image.srcset) image.srcset = image.getAttribute("srcset") ?? ""
  image.src = image.getAttribute("src") ?? ""
}

function offerRetry(wipe: Wipe) {
  const image = wipe.image
  if (!image) return
  const button = document.createElement("button")
  button.type = "button"
  button.className = "prompt retry-photo"
  button.innerHTML = "&gt; try again<i>_</i>"
  button.setAttribute("aria-label", "Image didn’t load. Try again")
  button.style.left = `${wipe.canvas.offsetLeft + wipe.canvas.offsetWidth / 2}px`
  button.style.top = `${wipe.top + wipe.height / 2}px`
  button.onclick = () => {
    button.remove()
    wipe.retryButton = null
    wipe.held = 0
    failures.set(image, 0)
    request(image)
  }
  wipe.retryButton = button
  document.body.append(button)
  paint(wipe)
}

function step(now: number) {
  const elapsed = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0
  lastFrame = now
  const still = prefersStill()
  let moving = false
  let pageEdge = Infinity
  for (const wipe of wipes) if (!wipe.image) pageEdge = wipe.top + photoEdge(wipe) * CELL

  for (const wipe of wipes) {
    const ready = !wipe.image || isReady(wipe.image)
    const previous = wipe.inkTime
    wipe.inkTime = Math.min(1, wipe.inkTime + elapsed / (wipe.image ? IMAGE_SECONDS : PAGE_SECONDS))
    if (!ready && !wipe.late && photoEdge(wipe) > 0) wipe.late = true
    if (wipe.late && ready) {
      // The page's own edge hasn't got here yet, so it can reveal the photo itself.
      if (still || (!wipe.photoTime && pageEdge < wipe.top)) {
        remove(wipe)
        continue
      }
      wipe.retryButton?.remove()
      wipe.retryButton = null
      wipe.photoTime = Math.min(1, wipe.photoTime + Math.max(elapsed, 0.001) / (IMAGE_SECONDS * 0.75))
    }
    if (wipe.late ? wipe.photoTime >= 1 : wipe.inkTime >= 1) {
      remove(wipe)
      continue
    }
    if (wipe.inkTime < 1 || wipe.photoTime || previous < 1) {
      moving = true
      paint(wipe)
      continue
    }
    // Waiting. Redraw about 12 times a second, and only while it can be seen.
    wipe.held += elapsed
    if (!wipe.retryButton && wipe.image && (failures.get(wipe.image) ?? 0) >= MAX_TRIES) offerRetry(wipe)
    const visible = wipe.top + wipe.height > scrollY && wipe.top < scrollY + innerHeight
    if (!wipe.retryButton && !still && now - wipe.drawnAt > 75 && visible) {
      wipe.drawnAt = now
      paint(wipe)
    }
  }

  if (!wipes.size) raf = 0
  else if (moving) raf = requestAnimationFrame(step)
  else {
    raf = 1
    setTimeout(() => requestAnimationFrame(step), 70)
  }
}

interface WipeOptions {
  left: number
  top: number
  width: number
  height: number
  startAt?: number
  image?: HTMLImageElement | null
  late?: boolean
  draw: (dots: Uint32Array, columns: number, rows: number) => void
}

function start({ left, top, width, height, startAt = 0, image = null, late = false, draw }: WipeOptions) {
  const columns = Math.floor(width / CELL)
  const rows = Math.floor(height / CELL)
  if (columns < 1 || rows < 1) return
  const canvas = document.createElement("canvas")
  canvas.width = columns
  canvas.height = rows
  canvas.className = "wipe"
  canvas.setAttribute("aria-hidden", "true")
  canvas.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px`
  const context = canvas.getContext("2d")
  if (!context) return
  const dots = new Uint32Array(columns * rows)
  draw(dots, columns, rows)
  const frame = context.createImageData(columns, rows)
  const wipe: Wipe = {
    canvas,
    context,
    frame,
    pixels: new Uint32Array(frame.data.buffer),
    dots,
    columns,
    rows,
    top,
    height,
    firstRow: Math.round(startAt / CELL),
    image,
    background: parseColor(getComputedStyle(document.body).backgroundColor),
    late,
    inkTime: late ? 1 : 0,
    photoTime: 0,
    held: 0,
    drawnAt: 0,
    retryButton: null,
  }
  wipes.add(wipe)
  paint(wipe)
  document.body.append(canvas)
  if (!raf) {
    lastFrame = 0
    raf = requestAnimationFrame(step)
  }
}

function startPhoto(image: HTMLImageElement, late: boolean) {
  const box = image.getBoundingClientRect()
  const preview = getPreview(image)
  start({
    left: box.left,
    top: box.top + scrollY,
    width: box.width,
    height: box.height,
    image,
    late,
    draw: (dots, columns, rows) => {
      if (preview) drawPhotoDots(dots, columns, rows, box, 0, 0, preview)
    },
  })
}

/** Stops everything at once and shows the real page. */
export function settle() {
  for (const wipe of wipes) remove(wipe)
  watcher?.disconnect()
  watcher = null
  for (const image of photosIn(document)) image.style.opacity = ""
}

/** Clears whatever is covering one photo, so it can be opened. */
export function uncover(image: HTMLImageElement) {
  for (const wipe of wipes) if (!wipe.image || wipe.image === image) remove(wipe)
}

/** Search draws its own transition, so nothing here should run at the same time. */
export function pauseWipes(value: boolean) {
  paused = value
  if (value) settle()
}

/**
 * Call when a page appears.
 * - "first": the document just loaded. The stylesheet reveals the text, so only photos are handled here.
 * - "forward": a link was followed. The page wipes in, quickly.
 * - "back": the browser's back or forward button. The same wipe, from wherever the page was left.
 * - "quiet": a resize, a theme change, or something else already animating. Text stays put; unfinished photos carry on.
 */
export function arrive(how: Navigation) {
  settle()
  const main = getMain()
  if (!main || paused) return

  const still = prefersStill()
  const wipePage = (how === "forward" || how === "back") && !still
  const onScreen: { image: HTMLImageElement; box: DOMRect }[] = []
  const below: HTMLImageElement[] = []

  for (const image of photosIn(main)) {
    if (!image.offsetWidth) continue
    const box = image.getBoundingClientRect()
    const ready = isReady(image)
    if (box.top < innerHeight && box.bottom > 0) {
      onScreen.push({ image, box })
      image.loading = "eager"
      imagesSeen.add(idOf(image))
    } else if (!ready || (!still && box.top > 0 && !imagesSeen.has(idOf(image)))) {
      below.push(image)
    }
    // It may have failed before this script was running.
    if (!ready && image.complete && image.currentSrc) onError(image)
  }

  // These sit under the page's wipe, so text never waits for a photo.
  for (const { image } of onScreen) if (!isReady(image)) startPhoto(image, how !== "first" || still)

  if (wipePage) {
    const width = Math.floor(document.documentElement.clientWidth / CELL) * CELL
    const lowest = Math.max(innerHeight, ...onScreen.map(({ box }) => box.bottom))
    const height = Math.floor(Math.min(document.documentElement.scrollHeight - scrollY, lowest) / CELL) * CELL
    const header = main.querySelector("header")?.getBoundingClientRect().top ?? 0
    const line = parseFloat(getComputedStyle(document.body).lineHeight) || 0
    start({
      left: 0,
      top: scrollY,
      width,
      height,
      startAt: Math.max(0, header + line),
      draw: (dots, columns, rows) => {
        drawTextDots(dots, columns, rows, main)
        for (const { image, box } of onScreen) {
          const preview = getPreview(image)
          if (preview) drawPhotoDots(dots, columns, rows, box, Math.round(box.left / CELL), Math.round(box.top / CELL), preview)
        }
      },
    })
  }

  watcher = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        const image = target as HTMLImageElement
        watcher?.unobserve(image)
        imagesSeen.add(idOf(image))
        startPhoto(image, prefersStill())
        image.style.opacity = ""
      }
    },
    { threshold: 0.15 }
  )
  for (const image of below) {
    image.style.opacity = "0"
    watcher.observe(image)
  }
}

/** A failed photo is tried again after 1, 2 and 4 seconds, then offers a button. */
function onError(image: HTMLImageElement) {
  const count = (failures.get(image) ?? 0) + 1
  failures.set(image, count)
  if (count >= MAX_TRIES) return
  setTimeout(() => {
    if (image.isConnected && failures.get(image) === count) request(image)
  }, 500 * 2 ** count)
}

const asPhoto = (target: EventTarget | null) =>
  target instanceof HTMLImageElement && target.dataset.photo !== undefined ? target : null

/** Starts listening for photos finishing or failing. Returns a function that stops. */
export function watchPhotos(): () => void {
  const handleLoad = async (event: Event) => {
    const image = asPhoto(event.target)
    if (!image) return
    await image.decode().catch(() => {})
    if (!image.naturalWidth) return
    loaded.set(idOf(image), image)
    failures.delete(image)
  }
  const handleError = (event: Event) => {
    const image = asPhoto(event.target)
    if (image) onError(image)
  }
  const handleOnline = () => {
    for (const image of failures.keys()) {
      failures.set(image, 0)
      if (image.isConnected) request(image)
      else failures.delete(image)
    }
  }
  document.addEventListener("load", handleLoad, true)
  document.addEventListener("error", handleError, true)
  addEventListener("online", handleOnline)
  return () => {
    document.removeEventListener("load", handleLoad, true)
    document.removeEventListener("error", handleError, true)
    removeEventListener("online", handleOnline)
    settle()
  }
}
