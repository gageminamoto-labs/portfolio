"use client"

import { useEffect, useRef } from "react"
import { useDialKit } from "dialkit"

/* A quiet night sky drawn in code: many faint pinpricks, a few brighter
 * stars with a soft glow, scattered at random. Stars sit at fixed fractions
 * of the screen (from a seeded random), so resizing keeps the same sky.
 * About 4% of the stars glimmer (adjustable in DialKit): an uneven flicker in brightness, like
 * starlight through moving air, unless reduced motion is on.
 *
 * Each side project in the bio owns one bright star. Hovering or focusing a
 * project's link makes its star flare up: brighter, with a halo and faint
 * spikes, easing in quickly and fading out slowly (see setStarFlare). */

type Star = {
  x: number // 0–1 across
  y: number // 0–1 down
  r: number // radius in CSS px
  alpha: number
  color: string
  bright: boolean
  phase: number
  speed: number
  /** 0–1; a star glimmers when this falls under its share (see glimmerChance). */
  glimmerRoll: number
}

const COLORS = ["#ffffff", "#dfe5ff", "#c3cfff", "#9fb2ff", "#8aa0ff"]
/** Roughly one star per this many square CSS pixels. */
const AREA_PER_STAR = 3200
const BRIGHT_SHARE = 0.035
/** How much likelier a bright star is to glimmer than the average star, as in
 * a real sky, where twinkling is easiest to see on the bright ones. */
const BRIGHT_GLIMMER_BIAS = 12.5

/** Chance that a bright or a dim star glimmers, so that `share` of all stars do. */
function glimmerChance(share: number) {
  const bright = Math.min(1, share * BRIGHT_GLIMMER_BIAS)
  const dim = Math.max(0, (share - BRIGHT_SHARE * bright) / (1 - BRIGHT_SHARE))
  return { bright, dim }
}

/* Glimmer settings. DialKit shows these locally and on Vercel previews; the
 * live site always uses the defaults. */
const GLIMMER_DIALS: {
  glimmeringPercent: [number, number, number, number]
  strength: [number, number, number, number]
  speed: [number, number, number, number]
  faintFloor: [number, number, number, number]
  hoverFlare: [number, number, number, number]
} = {
  glimmeringPercent: [5, 0, 15, 0.5], // percent of all stars that glimmer
  strength: [1.7, 0, 3, 0.1], // how far brightness swings
  speed: [1.5, 0.2, 3, 0.1],
  faintFloor: [0.5, 0, 1, 0.05], // faint glimmering stars are lifted to at least this brightness
  hoverFlare: [1, 0, 2, 0.05], // how big a project's star flares while its link is hovered
}
type GlimmerSettings = Record<keyof typeof GLIMMER_DIALS, number>

/* ---------- Hover flare ----------
 * The bio links and the canvas don't share a parent below the page, so the
 * link says which star should flare through this tiny module-level store. */
let flareTarget: number | null = null
const flareListeners = new Set<() => void>()

/** Flare the star for side project `index` (0, 1, 2…), or null to let it fade. */
export function setStarFlare(index: number | null) {
  if (flareTarget === index) return
  flareTarget = index
  for (const listener of flareListeners) listener()
}

/** Seconds for a flare to mostly arrive, and to mostly fade. */
const FLARE_IN = 0.12
const FLARE_OUT = 0.45
/** Most projects that get a star of their own. */
const FLARE_SLOTS = 8

/** The stars the projects own: the most prominent ones on the right, clear of
 * the text, so there are always enough even on a small screen. Kept in sky
 * order rather than size order, so neighbouring projects aren't neighbouring
 * stars. */
function pickFlareStars(stars: Star[], visible: number): number[] {
  const clear = stars
    .slice(0, visible)
    .flatMap((s, i) => (s.x > 0.52 && s.x < 0.95 && s.y > 0.1 && s.y < 0.8 ? [i] : []))
  const prominence = (i: number) => stars[i].r * stars[i].alpha
  return clear
    .sort((a, b) => prominence(b) - prominence(a))
    .slice(0, FLARE_SLOTS)
    .sort((a, b) => a - b)
}

const rgba = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/** A star burning brighter: a soft halo, faint cross spikes, a hot white core. */
function drawFlare(ctx: CanvasRenderingContext2D, s: Star, x: number, y: number, amount: number, size: number) {
  const grow = amount * size
  ctx.save()
  ctx.globalCompositeOperation = "lighter"

  // Sized off a common radius, so a faint star flares as boldly as a bright one.
  const r = Math.max(s.r, 1.2)
  const halo = r * (6 + 22 * grow)
  const glow = ctx.createRadialGradient(x, y, 0, x, y, halo)
  glow.addColorStop(0, rgba(s.color, 0.85 * amount))
  glow.addColorStop(0.15, rgba(s.color, 0.32 * amount))
  glow.addColorStop(0.45, rgba(s.color, 0.08 * amount))
  glow.addColorStop(1, rgba(s.color, 0))
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(x, y, halo, 0, Math.PI * 2)
  ctx.fill()

  const spike = r * (4 + 20 * grow)
  const thick = Math.max(0.75, r * 0.45)
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
  ]) {
    const line = ctx.createLinearGradient(x - dx * spike, y - dy * spike, x + dx * spike, y + dy * spike)
    line.addColorStop(0, rgba(s.color, 0))
    line.addColorStop(0.5, rgba("#ffffff", 0.9 * amount))
    line.addColorStop(1, rgba(s.color, 0))
    ctx.fillStyle = line
    if (dx) ctx.fillRect(x - spike, y - thick / 2, spike * 2, thick)
    else ctx.fillRect(x - thick / 2, y - spike, thick, spike * 2)
  }

  ctx.globalAlpha = amount
  ctx.fillStyle = "#ffffff"
  ctx.beginPath()
  ctx.arc(x, y, r * (1 + 0.6 * grow), 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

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
  // A separate sequence picks the glimmering stars, so the sky itself stays put.
  const pick = mulberry32(2026)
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
      glimmerRoll: pick(),
    }
  })
}

export function Starfield({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dials = useDialKit("Stars", GLIMMER_DIALS)
  // The draw loop reads the latest settings from here without restarting.
  const settings = useRef<GlimmerSettings>(dials)
  useEffect(() => {
    settings.current = dials
  }, [dials])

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
    let flareStars: number[] = []
    const flare = new Array<number>(FLARE_SLOTS).fill(0)
    let lastTime = 0

    const draw = (time: number) => {
      const { glimmeringPercent, strength, speed, faintFloor, hoverFlare } = settings.current
      const chance = glimmerChance(glimmeringPercent / 100)
      const animate = !reduceMotion.matches
      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < visible; i++) {
        const s = stars[i]
        const glimmer = animate && s.glimmerRoll < (s.bright ? chance.bright : chance.dim)
        // Three out-of-step waves add up to a flicker that never quite repeats.
        let twinkle = 1
        let alpha = s.alpha
        if (glimmer) {
          const t = time * 0.001 * s.speed * speed
          const wave =
            0.14 * Math.sin(t * 1.7 + s.phase) +
            0.09 * Math.sin(t * 4.1 + s.phase * 2.3) +
            0.05 * Math.sin(t * 9.3 + s.phase * 3.7)
          twinkle = Math.max(0, 1 + wave * strength)
          // A glimmer on the faintest stars would be invisible, so lift them a little.
          alpha = Math.max(alpha, faintFloor)
        }
        const x = s.x * width
        const y = s.y * height
        ctx.globalAlpha = Math.min(1, alpha * twinkle)
        ctx.fillStyle = s.color
        if (s.bright) {
          ctx.shadowColor = s.color
          ctx.shadowBlur = s.r * 5 * twinkle
        }
        ctx.beginPath()
        ctx.arc(x, y, s.r * (0.94 + 0.06 * twinkle), 0, Math.PI * 2)
        ctx.fill()
        if (s.bright) ctx.shadowBlur = 0
      }
      ctx.globalAlpha = 1

      // Ease each project's flare toward on or off. With reduced motion it
      // simply switches, which is a change in brightness, not movement.
      const dt = lastTime ? Math.min(0.1, (time - lastTime) / 1000) : 0
      lastTime = time
      for (let k = 0; k < FLARE_SLOTS; k++) {
        const target = flareTarget === k ? 1 : 0
        if (!animate) flare[k] = target
        else if (flare[k] !== target) {
          const tau = target ? FLARE_IN : FLARE_OUT
          flare[k] += (target - flare[k]) * (1 - Math.exp(-dt / tau))
          if (Math.abs(target - flare[k]) < 0.002) flare[k] = target
        }
        const star = flareStars[k]
        if (flare[k] > 0 && star !== undefined && hoverFlare > 0) {
          const s = stars[star]
          drawFlare(ctx, s, s.x * width, s.y * height, flare[k], hoverFlare)
        }
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      visible = Math.min(stars.length, Math.round((width * height) / AREA_PER_STAR))
      flareStars = pickFlareStars(stars, visible)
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

    // Without the animation loop (reduced motion, hidden tab) a flare still
    // needs drawing when the hovered link changes.
    const redraw = () => {
      if (reduceMotion.matches || document.hidden) draw(performance.now())
    }
    flareListeners.add(redraw)

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    start()
    reduceMotion.addEventListener("change", start)
    document.addEventListener("visibilitychange", start)

    return () => {
      cancelAnimationFrame(frame)
      flareListeners.delete(redraw)
      observer.disconnect()
      reduceMotion.removeEventListener("change", start)
      document.removeEventListener("visibilitychange", start)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className={`block size-full ${className}`} />
}
