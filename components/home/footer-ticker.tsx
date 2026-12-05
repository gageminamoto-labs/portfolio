"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Clock, Eye, FolderGit2, GitCommitHorizontal, Globe, Hammer, PenLine, Star } from "lucide-react"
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
  if (gap === 0) return "We share a time zone. Hi, neighbor"
  const hours = Math.abs(gap)
  const amount = `${hours} hour${hours === 1 ? "" : "s"}`
  return gap > 0 ? `You’re ${amount} ahead of me` : `You’re ${amount} behind me`
}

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

/* ---------- Visits ---------- */

const VISITED_KEY = "home-visit-counted"

/** Total visits. Counts this visit once per browser session; null until loaded or if counting is off. */
function useVisits() {
  const [visits, setVisits] = useState<number | null>(null)
  useEffect(() => {
    let counted = false
    try {
      counted = sessionStorage.getItem(VISITED_KEY) === "1"
      sessionStorage.setItem(VISITED_KEY, "1")
    } catch {
      // Storage can be blocked; then every visit just reads the total.
      counted = true
    }
    let cancelled = false
    fetch("/api/visits", { method: counted ? "GET" : "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { visits: number | null } | null) => {
        if (!cancelled && typeof data?.visits === "number" && data.visits > 0) setVisits(data.visits)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return visits
}

const FOOTER_DIALS: {
  line: SelectConfig
  status: SelectConfig
  rotate: boolean
  seconds: [number, number, number, number]
} = {
  line: { type: "select", options: LINE_OPTIONS, default: "rotate" },
  status: { type: "select", options: STATUS_OPTIONS, default: "live" },
  rotate: true,
  seconds: [5, 2, 15, 0.5],
}

/**
 * The homepage footer: one line that rotates through the latest GitHub
 * status, the time in Honolulu, the newest writing and project, and a few
 * live numbers. It starts on the GitHub status and pauses while hovered or
 * focused. Scrolling over it steps through the lines, and a click on a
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
  const liveVisits = useVisits()
  const visits = liveVisits ?? (pinned === "visits" ? SAMPLE_VISITS : null)
  const now = useNow()
  const stars = useStarCount()
  const reduceMotion = useReducedMotion()
  const [seed] = useState(() => Math.random())
  const [index, setIndex] = useState(0)
  // 1 = forward (new line rises from below), -1 = back (it drops in from above).
  const [direction, setDirection] = useState<1 | -1>(1)
  const [paused, setPaused] = useState(false)
  const step = (by: 1 | -1) => {
    setDirection(by)
    setIndex((i) => i + by)
  }

  const items = useMemo(() => {
    const status = activityLabel(activity)
    const github: TickerItem = {
      key: "github",
      icon: <ActivityIcon kind={activity.kind} />,
      text: activity.at && now ? `${status} ${timeAgo(Date.parse(activity.at), now)}` : status,
      href: activity.url,
      detail: activity.detail ? `Latest GitHub activity: ${status}, ${activity.detail}` : undefined,
    }

    const rest: TickerItem[] = []
    if (githubWeek && githubWeek.pushes > 0) {
      rest.push({
        key: "pushes",
        icon: <GitCommitHorizontal className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `Pushed ${githubWeek.pushes} time${githubWeek.pushes === 1 ? "" : "s"} this week`,
        href: "https://github.com/gageminamoto",
      })
    }
    if (githubWeek?.busiestRepo) {
      rest.push({
        key: "busiest",
        icon: <FolderGit2 className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `Spent most of this week in ${githubWeek.busiestRepo.name}`,
        href: githubWeek.busiestRepo.url,
      })
    }
    if (latestPost) {
      rest.push({
        key: "writing",
        icon: <PenLine className="size-[1em] shrink-0" aria-hidden="true" />,
        text: `Latest writing: ${latestPost.title}`,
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
    return [github, ...shuffled(rest, seed)]
  }, [activity, githubWeek, latestPost, workingOn, visits, now, stars, seed])

  const running = dials.rotate && !paused && !pinned && items.length > 1
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") step(1)
    }, dials.seconds * 1000)
    return () => window.clearInterval(id)
  }, [running, dials.seconds])

  // Scrolling over the footer steps through the lines: down for the next one,
  // up for the previous. One step per gesture, so a trackpad flick moves one line.
  const containerRef = useRef<HTMLDivElement>(null)
  const pinnedRef = useRef(pinned)
  useEffect(() => {
    pinnedRef.current = pinned
  }, [pinned])
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    let travel = 0
    let lastStep = 0
    const onWheel = (event: WheelEvent) => {
      if (pinnedRef.current) return
      event.preventDefault()
      const now = performance.now()
      if (now - lastStep < 450) return
      travel += Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
      if (Math.abs(travel) < 24) return
      const by = travel > 0 ? 1 : -1
      setDirection(by)
      setIndex((i) => i + by)
      travel = 0
      lastStep = now
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [])

  // A pinned line that isn't ready yet (time and stars wait for the browser) falls back to GitHub.
  const item = pinned
    ? (items.find((i) => i.key === pinned) ?? items[0])
    : items[((index % items.length) + items.length) % items.length]
  // Long lines wrap on phones rather than cutting off the punchline.
  const className = "inline-flex max-w-full items-start gap-[0.333em] leading-[1.2] text-[#7a8cdb] [&>svg]:mt-[0.1em] [&>img]:mt-[0.1em] [&>span:first-child]:mt-[0.1em]"
  const interactive = `${className} rounded-sm transition-colors duration-150 ease-out hover:text-[#a3b1ec] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a8cdb] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0d1530]`
  const content = (
    <>
      {item.icon}
      <span className="text-pretty">{item.text}</span>
    </>
  )
  const external = item.href && /^https?:/.test(item.href)

  return (
    <div
      ref={containerRef}
      className="flex min-h-[1.2em] items-center"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={item.key}
          className="flex max-w-full"
          custom={direction}
          variants={{
            enter: (d: number) =>
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: `${0.5 * d}em`, filter: "blur(2px)" },
            shown: { opacity: 1, y: 0, filter: "blur(0px)" },
            leave: (d: number) =>
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: `${-0.5 * d}em`, filter: "blur(2px)" },
          }}
          initial="enter"
          animate="shown"
          exit="leave"
          transition={{ duration: 0.28, ease: [0.19, 1, 0.22, 1] }}
        >
          {item.href ? (
            external ? (
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                title={item.detail}
                aria-label={item.detail}
                className={interactive}
              >
                {content}
              </a>
            ) : (
              <Link href={item.href} className={interactive}>
                {content}
              </Link>
            )
          ) : (
            <button
              type="button"
              onClick={() => step(1)}
              title="Show another"
              className={`${interactive} cursor-pointer text-left`}
            >
              {content}
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
