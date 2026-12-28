"use client"

import { useEffect, useRef } from "react"
import { BAYER } from "@/lib/terminal/wipe"

const DISSOLVE_MS = 600
/** How much of the snake is part way gone at any moment. */
const DISSOLVE_BAND = 0.3
const COLUMNS = 28
const ROWS = 13
const DIGITS: Record<string, string[]> = {
  4: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  0: [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
}

type Direction = readonly [number, number]
const DIRECTIONS: Record<string, Direction> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}
const ALL_DIRECTIONS = Object.values(DIRECTIONS)

const cellAt = (x: number, y: number) => ((y + ROWS) % ROWS) * COLUMNS + ((x + COLUMNS) % COLUMNS)
const next = (cell: number, [x, y]: Direction) => cellAt((cell % COLUMNS) + x, Math.floor(cell / COLUMNS) + y)

/** A snake eats the error. It plays itself until you steer. */
export function Snake({ message }: { message: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const scoreRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches

    let food = new Set<number>()
    let total = 0
    let body: number[] = []
    let direction: Direction = [1, 0]
    let queue: Direction[] = []
    let state: "play" | "won" | "lost" = "play"
    let growth = 0
    let wait = 0
    let steering = false
    /** 0 is whole, 1 is gone. */
    let dissolved = 0
    let raf = 0
    let timer: ReturnType<typeof setInterval> | undefined

    function describe() {
      if (!scoreRef.current) return
      const eaten = total - food.size
      scoreRef.current.textContent =
        state === "won"
          ? "You ate the error."
          : state === "lost"
            ? "Ouch. Tap to retry."
            : steering
              ? `${eaten}/${total} eaten`
              : matchMedia("(pointer: coarse)").matches
                ? "Swipe to steer"
                : "Arrow keys to steer"
    }

    function reset() {
      food = new Set()
      ;["4", "0", "4"].forEach((digit, place) =>
        DIGITS[digit].forEach((row, y) =>
          [...row].forEach((dot, x) => {
            if (dot === "#") food.add(cellAt(5 + place * 6 + x, 3 + y))
          })
        )
      )
      total = food.size
      body = [4, 3, 2, 1].map((x) => cellAt(x, 11))
      direction = [1, 0]
      queue = []
      state = "play"
      growth = 0
      cancelAnimationFrame(raf)
      dissolved = 0
      describe()
    }

    /** The shortest way to the nearest dot, wrapping at the edges. */
    function findWay(): Direction {
      const solid = new Set(body.slice(0, -1))
      const cameFrom = new Map<number, { cell: number; way: Direction } | null>([[body[0], null]])
      const open = [body[0]]
      for (let index = 0; index < open.length; index++) {
        const cell = open[index]
        if (food.has(cell)) {
          let step = cell
          for (;;) {
            const from = cameFrom.get(step)
            if (!from) return direction
            if (from.cell === body[0]) return from.way
            step = from.cell
          }
        }
        for (const way of [direction, ...ALL_DIRECTIONS]) {
          const neighbor = next(cell, way)
          if (cameFrom.has(neighbor) || solid.has(neighbor)) continue
          cameFrom.set(neighbor, { cell, way })
          open.push(neighbor)
        }
      }
      return ALL_DIRECTIONS.find((way) => !solid.has(next(body[0], way))) ?? direction
    }

    function draw() {
      if (!canvas || !context) return
      const ratio = devicePixelRatio || 1
      const width = canvas.clientWidth
      const size = width / COLUMNS
      if (canvas.width !== Math.round(width * ratio)) {
        canvas.width = Math.round(width * ratio)
        canvas.height = Math.round(size * ROWS * ratio)
      }
      const styles = getComputedStyle(document.documentElement)
      const ink = styles.getPropertyValue("--ink")
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, width, size * ROWS)

      const center = (cell: number) => [((cell % COLUMNS) + 0.5) * size, (Math.floor(cell / COLUMNS) + 0.5) * size]
      const dot = (cell: number, radius: number) => {
        const [x, y] = center(cell)
        context.beginPath()
        context.arc(x, y, size * radius, 0, 7)
        context.fill()
      }
      context.fillStyle = ink
      food.forEach((cell) => dot(cell, 0.34))

      context.strokeStyle = ink
      context.lineCap = context.lineJoin = "round"
      context.lineWidth = size * 0.8
      context.beginPath()
      body.forEach((cell, index) => {
        const [x, y] = center(cell)
        const previous = index ? center(body[index - 1]) : null
        const wrapped = previous && (Math.abs(previous[0] - x) > size * 1.5 || Math.abs(previous[1] - y) > size * 1.5)
        if (!previous || wrapped) context.moveTo(x, y)
        context.lineTo(x, y)
      })
      context.stroke()

      const [x, y] = center(body[0])
      context.fillStyle = styles.getPropertyValue("--bg")
      for (const side of [-1, 1]) {
        const eyeX = x + direction[0] * size * 0.12 + direction[1] * side * size * 0.17
        const eyeY = y + direction[1] * size * 0.12 + direction[0] * side * size * 0.17
        context.beginPath()
        if (state === "lost") context.fillRect(eyeX - size * 0.1, eyeY - size * 0.03, size * 0.2, size * 0.06)
        else {
          context.arc(eyeX, eyeY, size * 0.09, 0, 7)
          context.fill()
        }
      }
      if (dissolved) eraseSnake(context, size, ratio)

      // The board goes in underneath, so it shows through where the snake has gone.
      context.globalCompositeOperation = "destination-over"
      context.fillStyle = styles.getPropertyValue("--mute")
      context.globalAlpha = 0.4
      for (let cell = 0; cell < COLUMNS * ROWS; cell++) dot(cell, 0.06)
      context.globalAlpha = 1
      context.globalCompositeOperation = "source-over"
    }

    /** Clears the snake from head to tail in the site's dither pattern. */
    function eraseSnake(context: CanvasRenderingContext2D, size: number, ratio: number) {
      const pixel = size / 8
      const snap = (value: number) => Math.round(value * ratio) / ratio
      const edge = dissolved * (1 + DISSOLVE_BAND)
      body.forEach((cell, index) => {
        const left = (cell % COLUMNS) * size
        const top = Math.floor(cell / COLUMNS) * size
        const gone = (edge - index / body.length) / DISSOLVE_BAND
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            if (gone <= BAYER[y][x]) continue
            const x0 = snap(left + x * pixel)
            const y0 = snap(top + y * pixel)
            context.clearRect(x0, y0, snap(left + (x + 1) * pixel) - x0, snap(top + (y + 1) * pixel) - y0)
          }
        }
      })
    }

    function dissolve() {
      let start = 0
      const step = (now: number) => {
        start ||= now
        const time = Math.min(1, (now - start) / DISSOLVE_MS)
        dissolved = time < 0.5 ? 2 * time * time : 1 - 2 * (1 - time) ** 2
        draw()
        if (time < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }

    function advance() {
      if (document.hidden) return
      if (state !== "play") {
        if (!steering && ++wait > 14) {
          wait = 0
          reset()
          draw()
        }
        return
      }
      if (steering) {
        const turn = queue.shift()
        if (turn && (turn[0] !== -direction[0] || turn[1] !== -direction[1])) direction = turn
      } else direction = findWay()

      const head = next(body[0], direction)
      if (body.slice(0, -1).includes(head)) state = "lost"
      else {
        body.unshift(head)
        if (food.delete(head)) growth += 0.5
        if (growth >= 1) growth--
        else body.pop()
        if (!food.size) {
          state = "won"
          // Only for a person. The snake wins its own games all day.
          if (steering && !still) dissolve()
        }
      }
      describe()
      draw()
    }

    function steer(way: Direction) {
      if (!steering || state !== "play") {
        steering = true
        reset()
      }
      if (queue.length < 2) queue.push(way)
      describe()
      timer ??= setInterval(advance, 115)
    }

    const handleKey = (event: KeyboardEvent) => {
      const way = DIRECTIONS[event.key]
      const searching = document.documentElement.classList.contains("searching")
      if (!way || searching || event.metaKey || event.ctrlKey || event.altKey) return
      event.preventDefault()
      steer(way)
    }

    let touch: { x: number; y: number; moved: boolean } | null = null
    const toward = (x: number, y: number): Direction =>
      Math.abs(x) > Math.abs(y) ? [Math.sign(x) || 1, 0] : [0, Math.sign(y) || 1]
    const handleDown = (event: PointerEvent) => {
      touch = { x: event.clientX, y: event.clientY, moved: false }
      canvas.setPointerCapture(event.pointerId)
    }
    const handleMove = (event: PointerEvent) => {
      if (!touch) return
      const x = event.clientX - touch.x
      const y = event.clientY - touch.y
      if (Math.hypot(x, y) <= 18) return
      steer(toward(x, y))
      touch = { x: event.clientX, y: event.clientY, moved: true }
    }
    const handleUp = (event: PointerEvent) => {
      if (touch && !touch.moved) {
        const box = canvas.getBoundingClientRect()
        const size = box.width / COLUMNS
        const headX = ((body[0] % COLUMNS) + 0.5) * size
        const headY = (Math.floor(body[0] / COLUMNS) + 0.5) * size
        steer(toward(event.clientX - box.left - headX, event.clientY - box.top - headY))
      }
      touch = null
    }
    const handleCancel = () => {
      touch = null
    }

    reset()
    draw()
    if (!still) timer = setInterval(advance, 115)
    addEventListener("keydown", handleKey)
    canvas.addEventListener("pointerdown", handleDown)
    canvas.addEventListener("pointermove", handleMove)
    canvas.addEventListener("pointerup", handleUp)
    canvas.addEventListener("pointercancel", handleCancel)
    const sizes = new ResizeObserver(draw)
    sizes.observe(canvas)
    const theme = new MutationObserver(draw)
    theme.observe(document.documentElement, { attributeFilter: ["class"] })

    return () => {
      clearInterval(timer)
      cancelAnimationFrame(raf)
      removeEventListener("keydown", handleKey)
      canvas.removeEventListener("pointerdown", handleDown)
      canvas.removeEventListener("pointermove", handleMove)
      canvas.removeEventListener("pointerup", handleUp)
      canvas.removeEventListener("pointercancel", handleCancel)
      sizes.disconnect()
      theme.disconnect()
    }
  }, [])

  return (
    <div className="game">
      <canvas ref={canvasRef} role="img" aria-label="A snake eating the number 404" />
      <div>
        <p>{message}</p>
        <p ref={scoreRef} className="mute" />
      </div>
    </div>
  )
}
