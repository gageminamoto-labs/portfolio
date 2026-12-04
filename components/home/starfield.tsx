"use client"

import { useEffect, useRef } from "react"

/* A quiet night sky drawn in code: many faint pinpricks, a few brighter
 * stars with a soft glow, scattered at random. Stars sit at fixed fractions
 * of the screen (from a seeded random), so resizing keeps the same sky.
 * Bright stars twinkle slowly unless reduced motion is on. */

type Star = {
  x: number // 0–1 across
  y: number // 0–1 down
  r: number // radius in CSS px
  alpha: number
  color: string
  bright: boolean
  phase: number
  speed: number
}

const COLORS = ["#ffffff", "#dfe5ff", "#c3cfff", "#9fb2ff", "#8aa0ff"]
/** Roughly one star per this many square CSS pixels. */
const AREA_PER_STAR = 3200
const BRIGHT_SHARE = 0.035

/** Small deterministic PRNG so the sky is the same on every visit. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeStars(count: number): Star[] {
  const rand = mulberry32(1440)
  return Array.from({ length: count }, () => {
    const bright = rand() < BRIGHT_SHARE
    return {
      x: rand(),
      y: rand(),
      r: bright ? 1.1 + rand() * 0.9 : 0.35 + rand() ** 2 * 0.85,
      alpha: bright ? 0.75 + rand() * 0.25 : 0.18 + rand() ** 1.5 * 0.6,
      color: COLORS[Math.floor(rand() * COLORS.length)],
      bright,
      phase: rand() * Math.PI * 2,
      speed: 0.4 + rand() * 0.8,
    }
  })
}

export function Starfield({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    // Enough stars for a large screen; smaller screens draw a prefix of them.
    const stars = makeStars(Math.ceil((2560 * 1440) / AREA_PER_STAR))
    let width = 0
    let height = 0
    let visible = 0
    let frame = 0

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < visible; i++) {
        const s = stars[i]
        const twinkle =
          s.bright && !reduceMotion.matches
            ? 0.7 + 0.3 * Math.sin(time * 0.001 * s.speed + s.phase)
            : 1
        const x = s.x * width
        const y = s.y * height
        ctx.globalAlpha = s.alpha * twinkle
        ctx.fillStyle = s.color
        if (s.bright) {
          ctx.shadowColor = s.color
          ctx.shadowBlur = s.r * 5
        }
        ctx.beginPath()
        ctx.arc(x, y, s.r, 0, Math.PI * 2)
        ctx.fill()
        if (s.bright) ctx.shadowBlur = 0
      }
      ctx.globalAlpha = 1
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      visible = Math.min(stars.length, Math.round((width * height) / AREA_PER_STAR))
      draw(performance.now())
    }

    const loop = (time: number) => {
      draw(time)
      frame = requestAnimationFrame(loop)
    }
    const start = () => {
      cancelAnimationFrame(frame)
      if (!reduceMotion.matches && !document.hidden) frame = requestAnimationFrame(loop)
      else draw(performance.now())
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    start()
    reduceMotion.addEventListener("change", start)
    document.addEventListener("visibilitychange", start)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      reduceMotion.removeEventListener("change", start)
      document.removeEventListener("visibilitychange", start)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className={`block size-full ${className}`} />
}
