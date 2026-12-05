"use client"

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import {
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  useVelocity,
  type MotionValue,
} from "motion/react"
import { Clock, Eye, FolderGit2, GitCommitHorizontal, Globe, Hammer, Hand, Hash, PenLine, Star } from "lucide-react"
import { useDialKit, type SelectConfig } from "dialkit"
import {
  ActivityIcon,
  STATUS_OPTIONS,
  activityLabel,
  previewActivity,
} from "@/components/home/activity"
import type { LatestActivity } from "@/lib/activity-kinds"
import type { GitHubWeek } from "@/lib/github-activity"

export interface LatestPost {
  title: string
  slug: string
}

interface TickerItem {
  key: string
  icon: React.ReactNode
  text: string
  href?: string
  /** Longer text for hover and screen readers. */
  detail?: string
}

const HONOLULU = "Pacific/Honolulu"
const HONOLULU_UTC_OFFSET = -10 // Hawaiʻi has no daylight saving time.
// Same density as the starfield, so the count matches what's drawn.
const AREA_PER_STAR = 3200

/* ---------- Clock ---------- */

/** The current time to the half minute, on the client only (null on the server). */
function subscribeClock(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000)
  return () => window.clearInterval(id)
}
const readClock = () => Math.floor(Date.now() / 30_000) * 30_000
const useNow = () => useSyncExternalStore(subscribeClock, readClock, () => null)

function subscribeSize(onChange: () => void) {
  window.addEventListener("resize", onChange)
  return () => window.removeEventListener("resize", onChange)
}
const readStars = () => Math.round((window.innerWidth * window.innerHeight) / AREA_PER_STAR)
const useStarCount = () => useSyncExternalStore(subscribeSize, readStars, () => null)

function timeAgo(from: number, now: number): string {
  const minutes = Math.max(0, Math.round((now - from) / 60_000))
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? "yesterday" : `${days} days ago`
}

function honoluluTime(now: number) {
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: HONOLULU,
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h12",
  })
    .format(now)
    .replace(/\s?([AP]M)$/, (_, period: string) => ` ${period.toLowerCase()}`)
  return `${time} in Honolulu`
}

/** True when the visitor's own clock is set to Hawaiʻi time. */
const inHawaii = () => Intl.DateTimeFormat().resolvedOptions().timeZone === HONOLULU

function timeZoneGap(): string {
  const visitor = -new Date().getTimezoneOffset() / 60
  const gap = visitor - HONOLULU_UTC_OFFSET
  if (gap === 0) return "You and Gage share a time zone. Hi, neighbor"
  const hours = Math.abs(gap)
  const amount = `${hours} hour${hours === 1 ? "" : "s"}`
  return gap > 0 ? `You’re ${amount} ahead of Gage` : `You’re ${amount} behind Gage`
}

/* ---------- Greeting ---------- */

/** Hello in the visitor's browser language. English and unknown languages get "Aloha". */
const HELLO: Record<string, string> = {
  es: "¡Hola!",
  fr: "Bonjour !",
  de: "Hallo!",
  it: "Ciao!",
  pt: "Olá!",
  nl: "Hallo!",
  sv: "Hej!",
  da: "Hej!",
  nb: "Hei!",
  no: "Hei!",
  fi: "Hei!",
  pl: "Cześć!",
  cs: "Ahoj!",
  ru: "Привет!",
  uk: "Привіт!",
  el: "Γεια σου!",
  tr: "Merhaba!",
  ar: "مرحبا!",
  he: "שלום!",
  hi: "नमस्ते!",
  th: "สวัสดี!",
  vi: "Xin chào!",
  id: "Halo!",
  ms: "Helo!",
  tl: "Kumusta!",
  fil: "Kumusta!",
  ja: "こんにちは!",
  ko: "안녕하세요!",
  zh: "你好!",
}

function greeting(language: string): string {
  const code = language.toLowerCase().split("-")[0]
  if (code === "haw") return "Aloha mai! E komo mai"
  const hello = HELLO[code]
  return hello ? `${hello} Aloha from Honolulu` : "Aloha! Thanks for stopping by"
}

const noSubscribe = () => () => {}
const useLanguage = () =>
  useSyncExternalStore(noSubscribe, () => navigator.language || "en", () => null)

/* ---------- Order ---------- */

/** A shuffle that stays put between renders, so items don't jump around. */
function shuffled<T extends { key: string }>(items: T[], seed: number): T[] {
  const score = (key: string) => {
    let h = Math.floor(seed * 2 ** 31)
    for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 2654435761)
    return h >>> 0
  }
  return [...items].sort((a, b) => score(a.key) - score(b.key))
}

/** Every line the footer can show, for the DialKit "Line" picker. */
const LINE_OPTIONS = [
  { value: "rotate", label: "Rotate all" },
  { value: "github", label: "GitHub status" },
  { value: "time", label: "Honolulu time" },
  { value: "timezone", label: "Time zone gap" },
  { value: "pushes", label: "Pushes this week" },
  { value: "busiest", label: "Busiest repo" },
  { value: "writing", label: "Latest writing" },
  { value: "building", label: "Working on" },
  { value: "visits", label: "Total visits" },
  { value: "visitor", label: "Visitor number" },
  { value: "greeting", label: "Greeting" },
  { value: "stars", label: "Star count" },
]

/* Sample data so a line can be previewed when its live data is missing
 * (GitHub unreachable, no Notion keys locally). Only used while pinned. */
const SAMPLE_WEEK: GitHubWeek = {
  pushes: 12,
  busiestRepo: { name: "portfolio", url: "https://github.com/gageminamoto/portfolio" },
}
const SAMPLE_POST: LatestPost = { title: "Sample post title", slug: "sample" }
const SAMPLE_VISITS = 1234
const SAMPLE_VISITOR = 1201

/* ---------- Visits ---------- */

const VISITED_KEY = "home-visit-counted"
const VISITOR_KEY = "home-visitor-number"

/**
 * Total visits, and this visitor's number: the total right after their visit
 * was counted. Counts this visit once per browser session, so the number holds
 * across reloads. Both are null until loaded or if counting is off.
 */
function useVisits() {
  const [visits, setVisits] = useState<number | null>(null)
  const [visitor, setVisitor] = useState<number | null>(null)
  useEffect(() => {
    let counted = false
    let storedVisitor: number | null = null
    try {
      counted = sessionStorage.getItem(VISITED_KEY) === "1"
      sessionStorage.setItem(VISITED_KEY, "1")
      if (counted) storedVisitor = Number(sessionStorage.getItem(VISITOR_KEY)) || null
    } catch {
      // Storage can be blocked; then every visit just reads the total.
      counted = true
    }
    let cancelled = false
    fetch("/api/visits", { method: counted ? "GET" : "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { visits: number | null } | null) => {
        if (cancelled || typeof data?.visits !== "number" || data.visits <= 0) return
        setVisits(data.visits)
        if (counted) {
          setVisitor(storedVisitor)
        } else {
          setVisitor(data.visits)
          try {
            sessionStorage.setItem(VISITOR_KEY, String(data.visits))
          } catch {
            // Not kept; the line just won't show after a reload.
          }
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return { visits, visitor }
}

const FOOTER_DIALS: {
  line: SelectConfig
  status: SelectConfig
  rotate: boolean
  seconds: [number, number, number, number]
  fidget: {
    _collapsed: boolean
    /** Gesture distance per line, as a fraction of a row. */
    step: [number, number, number, number]
    /** Extra lines thrown per 1000px/s of release speed. */
    throw: [number, number, number, number]
    maxThrow: [number, number, number, number]
    /** Most lines a spin can queue ahead of where the reel is. */
    lead: [number, number, number, number]
    /** Fastest the strip visibly moves, in lines/second. A faster spin still
     * gets through its lines on time; the ones it can't show are skipped
     * behind the blur, so it never strobes or washes out. */
    topSpeed: [number, number, number, number]
    /** Lines/second of travel before any blur shows. A single step peaks
     * around 9, so above that one-by-one stepping stays sharp. */
    blurFrom: [number, number, number, number]
    /** Blur in px per line/second above blurFrom. */
    blur: [number, number, number, number]
    blurMax: [number, number, number, number]
    /** Room above and below the row for blur to fade out in, in px. */
    fade: [number, number, number, number]
    snapDuration: [number, number, number, number]
    snapBounce: [number, number, number, number]
  }
} = {
  line: { type: "select", options: LINE_OPTIONS, default: "rotate" },
  status: { type: "select", options: STATUS_OPTIONS, default: "live" },
  rotate: true,
  seconds: [5, 2, 15, 0.5],
  fidget: {
    _collapsed: true,
    step: [0.55, 0.2, 1.5, 0.05],
    throw: [0.9, 0, 4, 0.05],
    maxThrow: [6, 0, 12, 1],
    lead: [30, 1, 80, 1],
    topSpeed: [30, 8, 80, 1],
    blurFrom: [11, 0, 40, 0.5],
    blur: [0.45, 0, 3, 0.05],
    blurMax: [9, 0, 24, 0.5],
    fade: [14, 0, 48, 1],
    snapDuration: [0.42, 0.15, 1.2, 0.01],
    snapBounce: [0.22, 0, 0.8, 0.01],
  },
}

/**
 * The homepage footer: one line that rotates through the latest GitHub
 * status, the time in Honolulu, the newest writing and project, and a few
 * live numbers. It starts on the GitHub status and pauses while hovered or
 * focused. It is also fidgetable: scroll, drag or flick it and it steps
 * through the lines, blurring along the direction of travel and throwing
 * several lines on a fast flick. It only ever rests on a whole line, so every
 * line is read in its final position. Arrow keys step it, and a click on a
 * non-link line skips ahead.
 */
export function FooterTicker({
  activity: liveActivity,
  githubWeek: liveWeek,
  latestPost: livePost,
  workingOn: liveWorkingOn,
}: {
  activity: LatestActivity
  githubWeek: GitHubWeek | null
  latestPost: LatestPost | null
  /** "Working on …" line, from Linear or else the project marked as building. */
  workingOn: string | null
}) {
  const dials = useDialKit("Footer", FOOTER_DIALS)
  const activity = previewActivity(liveActivity, dials.status)
  // Previewing a status holds the footer on the GitHub line.
  const pinned = dials.status !== "live" ? "github" : dials.line !== "rotate" ? dials.line : null
  const githubWeek =
    liveWeek ?? (pinned === "pushes" || pinned === "busiest" ? SAMPLE_WEEK : null)
  const latestPost = livePost ?? (pinned === "writing" ? SAMPLE_POST : null)
  const workingOn = liveWorkingOn ?? (pinned === "building" ? "Working on a sample project" : null)
  const { visits: liveVisits, visitor: liveVisitor } = useVisits()
  const visits = liveVisits ?? (pinned === "visits" ? SAMPLE_VISITS : null)
  const visitor = liveVisitor ?? (pinned === "visitor" ? SAMPLE_VISITOR : null)
  const language = useLanguage()
  const now = useNow()
  const stars = useStarCount()
  const reduceMotion = useReducedMotion()
  // The server and the first client render must agree, so the order starts
  // fixed and only shuffles once mounted. With Math.random() in the initial
  // state the two renders disagree and React throws out the tree.
  const [seed, setSeed] = useState(0)
  useEffect(() => setSeed(Math.random()), [])
  const [paused, setPaused] = useState(false)

  const items = useMemo(() => {
    const status = activityLabel(activity)
    const github: TickerItem = {
      key: "github",
      icon: <ActivityIcon kind={activity.kind} />,
      // Says what the status is about; the status reads on lowercase after it.
      text: `Latest change: ${status.charAt(0).toLowerCase()}${status.slice(1)}${
        activity.at && now ? ` ${timeAgo(Date.parse(activity.at), now)}` : ""
      }`,
      href: activity.url,
      detail: activity.detail ? `Latest GitHub activity: ${status}, ${activity.detail}` : undefined,
    }

    const rest: TickerItem[] = []
    if (githubWeek && githubWeek.pushes > 0) {
      rest.push({
        key: "pushes",
        icon: <GitCommitHorizontal className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `Gage pushed ${githubWeek.pushes} time${githubWeek.pushes === 1 ? "" : "s"} this week`,
        href: "https://github.com/gageminamoto",
      })
    }
    if (githubWeek?.busiestRepo) {
      rest.push({
        key: "busiest",
        icon: <FolderGit2 className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `Gage spent most of this week in ${githubWeek.busiestRepo.name}`,
        href: githubWeek.busiestRepo.url,
      })
    }
    if (latestPost) {
      rest.push({
        key: "writing",
        icon: <PenLine className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `Gage’s latest post: ${latestPost.title}`,
        href: `/writing/${latestPost.slug}?from=home`,
      })
    }
    if (workingOn) {
      rest.push({
        key: "building",
        icon: <Hammer className="size-[1em] shrink-0" aria-hidden="true" />,
        text: workingOn,
      })
    }
    if (visits) {
      rest.push({
        key: "visits",
        icon: <Eye className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `${visits.toLocaleString()} total visits`,
      })
    }
    // These need the visitor's clock and screen, so they join after load.
    if (now) {
      rest.push(
        { key: "time", icon: <Clock className="size-[1em] shrink-0" aria-hidden="true" />, text: honoluluTime(now) },
        inHawaii()
          ? {
              key: "timezone",
              icon: (
                <span className="w-[1em] shrink-0 text-center leading-none" aria-hidden="true">
                  🤙
                </span>
              ),
              text: "Howzit, brah?",
            }
          : { key: "timezone", icon: <Globe className="size-[1em] shrink-0" aria-hidden="true" />, text: timeZoneGap() },
      )
    }
    if (stars) {
      rest.push({
        key: "stars",
        icon: <Star className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `${stars.toLocaleString()} stars on your screen right now`,
      })
    }
    if (visitor) {
      rest.push({
        key: "visitor",
        icon: <Hash className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `You’re visitor #${visitor.toLocaleString()}`,
      })
    }
    if (language) {
      rest.push({
        key: "greeting",
        icon: <Hand className="size-[1em] shrink-0" aria-hidden="true" />,
        text: greeting(language),
      })
    }
    return [github, ...shuffled(rest, seed)]
  }, [activity, githubWeek, latestPost, workingOn, visits, visitor, language, now, stars, seed])


  const running = dials.rotate && !paused && !pinned && items.length > 1

  /* ---------- Fidget ----------
   * The position is a fractional line number rather than an index, so a wheel
   * or drag tracks the gesture 1:1, a flick coasts on inertia, and whatever
   * line is nearest when the coast runs out is where it settles. Blur is
   * driven by the velocity of that same value and is vertical only, so it
   * reads as motion rather than as a soft focus. */
  const containerRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const blurRef = useRef<SVGFEGaussianBlurElement>(null)
  const filterId = `footer-blur-${useId().replace(/:/g, "")}`

  // offset is where the reel logically is and can move as fast as a spin
  // asks. shown is what's drawn: it follows offset but never moves faster
  // than topSpeed, and drops whole lines to keep up instead.
  const offset = useMotionValue(0)
  const shown = useMotionValue(0)
  const velocity = useVelocity(offset)
  const [base, setBase] = useState(0)
  const baseRef = useRef(0)
  const local = useTransform(shown, (o) => o - base)

  const fidget = dials.fidget
  const fidgetRef = useRef(fidget)
  fidgetRef.current = fidget
  const reduceRef = useRef(reduceMotion)
  reduceRef.current = reduceMotion
  const pinnedRef = useRef(pinned)
  pinnedRef.current = pinned

  // Past a fraction of a line per frame, motion stops reading as motion: the
  // strip strobes, appears to crawl or run backwards, and the blur smears it
  // to nothing. So the drawn strip moves at most topSpeed, and when it falls
  // behind it skips whole lines. A whole-line skip changes which lines are in
  // the strip, not where they sit, so it can't be seen as a jump.
  const lastOffset = useRef(0)
  useAnimationFrame((_, dt) => {
    const o = offset.get()
    const moved = o - lastOffset.current
    lastOffset.current = o
    const s = shown.get()
    if (o === s) return
    if (reduceRef.current) {
      shown.set(o)
      return
    }
    const budget = (fidgetRef.current.topSpeed * Math.min(dt, 50)) / 1000
    const step = Math.max(-budget, Math.min(budget, moved))
    let next = s + step
    // Skip toward the target, never past it, so any leftover gap is still
    // ahead and closing it keeps the strip moving the same way.
    next += Math.trunc(o - next)
    const spare = budget - Math.abs(step)
    next += Math.max(-spare, Math.min(spare, o - next))
    shown.set(Math.abs(o - next) < 1e-4 ? o : next)
  })

  // Which line sits in the window. Tracked as state so the rendered strip
  // follows along, but only when the rounded position actually changes.
  useMotionValueEvent(shown, "change", (o) => {
    const rounded = Math.round(o)
    if (rounded !== baseRef.current) {
      baseRef.current = rounded
      setBase(rounded)
    }
  })

  // Blur tracks momentum, not movement: stepping one line at a time stays
  // sharp, and the smear builds as a throw carries further and faster.
  const blurPx = useTransform(velocity, (v) => {
    const f = fidgetRef.current
    const over = Math.max(0, Math.abs(v) - f.blurFrom)
    return Math.min(over * f.blur, f.blurMax)
  })
  useMotionValueEvent(blurPx, "change", (amount) => {
    const track = trackRef.current
    const blur = blurRef.current
    if (!track || !blur) return
    // Dropping the filter at rest keeps the text crisp; a live filter softens it.
    if (reduceRef.current || amount < 0.05) {
      if (track.style.filter !== "none") track.style.filter = "none"
      return
    }
    blur.setAttribute("stdDeviation", `0 ${amount.toFixed(2)}`)
    track.style.filter = `url(#${filterId})`
  })

  // While the strip is moving, nothing in it takes the pointer. Otherwise each
  // line passing under the cursor flips it between pointer and default, and
  // the hover colour strobes along with it. Set straight on the node: this
  // changes many times a second and should not re-render anything.
  useMotionValueEvent(velocity, "change", (v) => {
    const track = trackRef.current
    if (!track) return
    const want = Math.abs(v) > 0.05 ? "none" : ""
    if (track.style.pointerEvents !== want) track.style.pointerEvents = want
  })

  // One row height for every line, taken from the tallest rendered line, so
  // rows never overlap and the strip doesn't jitter when a line wraps.
  const [stepPx, setStepPx] = useState(0)
  const rowEls = useRef(new Map<number, HTMLDivElement>())
  const measure = (el: HTMLDivElement | null, slot: number) => {
    if (el) rowEls.current.set(slot, el)
    else rowEls.current.delete(slot)
  }
  useEffect(() => {
    const sync = () => {
      let tallest = 0
      for (const el of rowEls.current.values()) tallest = Math.max(tallest, el.offsetHeight)
      if (tallest > 0) setStepPx((current) => (Math.abs(current - tallest) > 0.5 ? tallest : current))
    }
    sync()
    const observer = new ResizeObserver(sync)
    for (const el of rowEls.current.values()) observer.observe(el)
    return () => observer.disconnect()
  }, [items, base])

  const coast = useRef<{ stop: () => void } | null>(null)
  // The strip animates between whole lines and never rests between them, so a
  // line is always read in its final position. Gestures are collected as
  // distance and spent a line at a time; they never drive the position directly.
  const target = useRef(0)

/** Move whole lines. Several at once is a throw. */
  const advance = (by: number) => {
    if (!by) return
    const f = fidgetRef.current
    // Spinning hard keeps the reel at full speed instead of queueing dozens
    // of lines it would then have to race through faster than the eye can
    // follow (strobing, then washing out to nothing under the blur).
    const at = Math.round(offset.get())
    const next = Math.max(at - f.lead, Math.min(at + f.lead, Math.round(target.current) + by))
    if (next === target.current && coast.current) return
    coast.current?.stop()
    target.current = next
    const distance = Math.max(1, Math.abs(target.current - offset.get()))
    coast.current = animate(
      offset,
      target.current,
      reduceRef.current
        ? { duration: 0 }
        : {
            type: "spring",
            // A longer throw reels faster per line, then lands.
            visualDuration: f.snapDuration * Math.min(1 + (distance - 1) * 0.22, 2.2),
            bounce: f.snapBounce,
            // This value counts lines, not pixels, so the stock rest
            // thresholds (restSpeed 10) call it done while it is still
            // visibly moving and it jumps the last stretch. These are the
            // same thresholds expressed at line scale.
            restSpeed: 0.02,
            restDelta: 0.0004,
          },
    )
  }

  /** Gesture distance, spent one line at a time as it crosses the threshold. */
  const travel = useRef(0)
  const feedTravel = (delta: number) => {
    const threshold = Math.max(8, stepPx * fidgetRef.current.step)
    travel.current += delta
    let steps = 0
    while (Math.abs(travel.current) >= threshold) {
      const by = travel.current > 0 ? 1 : -1
      travel.current -= by * threshold
      steps += by
    }
    if (steps) advance(steps)
  }

  /** Let go: throw a few more lines, scaled by how fast it was going. */
  const release = (speed: number) => {
    travel.current = 0
    if (reduceRef.current || !stepPx) return
    const f = fidgetRef.current
    const thrown = Math.round((speed / 1000) * f.throw)
    advance(Math.max(-f.maxThrow, Math.min(f.maxThrow, thrown)))
  }

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") advance(1)
    }, dials.seconds * 1000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, dials.seconds])

  // A pinned line holds still, so the dial shows exactly what it names.
  useEffect(() => {
    if (!pinned) return
    const at = items.findIndex((i) => i.key === pinned)
    if (at >= 0) {
      coast.current?.stop()
      target.current = at
      offset.set(at)
      shown.set(at)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned, items])

  // Wheel and trackpad: distance in, whole lines out.
  useEffect(() => {
    const el = containerRef.current
    if (!el || !stepPx) return
    let endTimer = 0
    let lastAt = 0
    let speed = 0
    const onWheel = (event: WheelEvent) => {
      if (pinnedRef.current) return
      event.preventDefault()
      const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
      const at = performance.now()
      const gap = lastAt ? Math.max(8, at - lastAt) : 16
      lastAt = at
      speed = speed * 0.7 + (delta / gap) * 1000 * 0.3
      feedTravel(delta)
      window.clearTimeout(endTimer)
      endTimer = window.setTimeout(() => {
        release(speed)
        speed = 0
        lastAt = 0
      }, 90)
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => {
      window.clearTimeout(endTimer)
      el.removeEventListener("wheel", onWheel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepPx])

  // Grab and throw it. Mouse only: on a touchscreen a vertical drag here is the
  // visitor scrolling the page, and taking that over would be rude.
  const drag = useRef<{ id: number; y: number; moved: number; at: number; speed: number } | null>(null)
  const dragged = useRef(false)
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pinned || event.pointerType !== "mouse" || event.button !== 0 || !stepPx) return
    coast.current?.stop()
    dragged.current = false
    drag.current = { id: event.pointerId, y: event.clientY, moved: 0, at: performance.now(), speed: 0 }
    containerRef.current?.setPointerCapture(event.pointerId)
    event.preventDefault() // no text selection mid-drag
  }
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const held = drag.current
    if (!held || event.pointerId !== held.id) return
    const dy = event.clientY - held.y
    const at = performance.now()
    const gap = Math.max(8, at - held.at)
    held.y = event.clientY
    held.at = at
    held.moved += Math.abs(dy)
    held.speed = held.speed * 0.7 + (-dy / gap) * 1000 * 0.3
    feedTravel(-dy)
  }
  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const held = drag.current
    if (!held || event.pointerId !== held.id) return
    drag.current = null
    dragged.current = held.moved > 4
    containerRef.current?.releasePointerCapture(event.pointerId)
    release(held.speed)
  }
  // A drag that ends on a link shouldn't navigate.
  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!dragged.current) return
    event.preventDefault()
    event.stopPropagation()
    dragged.current = false
  }
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (pinned) return
    if (event.key === "ArrowDown") {
      event.preventDefault()
      advance(1)
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      advance(-1)
    }
  }

  const fade = reduceMotion ? 0 : fidget.fade
  const mask = fade
    ? `linear-gradient(to bottom, transparent 0px, #000 ${fade}px, #000 calc(100% - ${fade}px), transparent 100%)`
    : undefined

  return (
    <div
      ref={containerRef}
      className="relative min-h-[1.2em]"
      style={{ height: stepPx || undefined }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={onClickCapture}
      onKeyDown={onKeyDown}
    >
      {/* Vertical-only blur, so a fast scroll smears along the direction of travel. */}
      <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0">
        <filter id={filterId} x="-10%" y="-200%" width="120%" height="500%" colorInterpolationFilters="sRGB">
          <feGaussianBlur ref={blurRef} stdDeviation="0 0" />
        </filter>
      </svg>
      {/* Taller than the row and masked at both ends: a line on its way past
          fades out rather than hitting a hard edge. The row box itself stays
          fully opaque, so a line at rest is untouched. */}
      <div
        className="absolute inset-x-0 overflow-hidden"
        style={{
          top: -fade,
          bottom: -fade,
          maskImage: mask,
          WebkitMaskImage: mask,
        }}
      >
        <div ref={trackRef} className="absolute inset-x-0" style={{ top: fade }}>
          {SLOTS.map((slot) => (
            <TickerRow
              key={slot}
              item={items[mod(base + slot, items.length)]}
              slot={slot}
              local={local}
              stepPx={stepPx}
              active={slot === 0}
              onSkip={() => advance(1)}
              measure={measure}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------- One line of the strip ---------- */

const mod = (n: number, m: number) => ((n % m) + m) % m

/** Lines rendered above and below the one in the window. */
const SLOTS = [-3, -2, -1, 0, 1, 2, 3]

const ROW =
  "inline-flex max-w-full items-start gap-[0.333em] leading-[1.2] text-[#7a8cdb] [&>svg]:mt-[0.1em] [&>img]:mt-[0.1em] [&>span:first-child]:mt-[0.1em]"
const ROW_INTERACTIVE = `${ROW} rounded-sm transition-colors duration-150 ease-out hover:text-[#a3b1ec] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a8cdb] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0d1530]`

function TickerRow({
  item,
  slot,
  local,
  stepPx,
  active,
  onSkip,
  measure,
}: {
  item: TickerItem
  slot: number
  /** Position in lines, relative to the line in the window. */
  local: MotionValue<number>
  stepPx: number
  active: boolean
  onSkip: () => void
  measure: (el: HTMLDivElement | null, slot: number) => void
}) {
  const step = stepPx || 1
  const y = useTransform(local, (l) => (slot - l) * step)
  const opacity = useTransform(local, (l) => Math.max(0, 1 - Math.abs(slot - l)))
  const content = (
    <>
      {item.icon}
      <span className="text-pretty">{item.text}</span>
    </>
  )
  const external = item.href && /^https?:/.test(item.href)
  return (
    <motion.div
      ref={(el) => {
        measure(el, slot)
      }}
      className={`absolute inset-x-0 top-0 flex max-w-full ${active ? "" : "pointer-events-none"}`}
      style={{ y, opacity }}
      aria-hidden={!active}
    >
      {item.href ? (
        external ? (
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            title={item.detail}
            aria-label={item.detail}
            tabIndex={active ? undefined : -1}
            className={ROW_INTERACTIVE}
          >
            {content}
          </a>
        ) : (
          <Link href={item.href} tabIndex={active ? undefined : -1} className={ROW_INTERACTIVE}>
            {content}
          </Link>
        )
      ) : (
        <button
          type="button"
          onClick={onSkip}
          title="Show another"
          tabIndex={active ? undefined : -1}
          className={`${ROW_INTERACTIVE} cursor-pointer text-left`}
        >
          {content}
        </button>
      )}
    </motion.div>
  )
}
