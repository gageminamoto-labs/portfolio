"use client"

import Link from "next/link"
import * as Dialog from "@radix-ui/react-dialog"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ChevronRight, X } from "lucide-react"
import useSWR from "swr"
import { lastOpenedHomeView, setHomeView, useHomeView, type HomeView } from "@/components/home/home-view"
import { writingFetcher } from "@/components/writing-section"
import type { NotionWritingPost } from "@/lib/notion"
import { portfolioData } from "@/lib/portfolio-data"

const PANEL_ID = "home-panel"
const TRIGGER_ATTR = "data-home-panel-trigger"
const TITLES: Record<HomeView, string> = { about: "About", writing: "Writing" }

const focusRing =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#667cd2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1530]"

/** "About" / "Writing" in the homepage link row: opens (or closes) its panel. */
export function PanelLink({ view, children }: { view: HomeView; children: React.ReactNode }) {
  const open = useHomeView() === view
  return (
    // A real link, so crawlers and the Markdown copy see /about and /writing.
    // A plain click opens the panel instead; modified clicks (new tab) follow the link.
    <a
      href={`/${view}`}
      {...{ [TRIGGER_ATTR]: view }}
      aria-expanded={open}
      aria-controls={open ? PANEL_ID : undefined}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        setHomeView(open ? null : view)
      }}
      className={`cursor-pointer transition-colors duration-150 ease-out hover:text-[#97a7e8] aria-expanded:text-white ${focusRing}`}
    >
      {children}
    </a>
  )
}

/* ---------- About ---------- */

/** Renders bio text with [label](url) links; {a|b|c} picks "Software designer"
 * (the homepage's wording) or else the first option. */
function RichText({ text }: { text: string }) {
  const parts: React.ReactNode[] = []
  const pattern = /\[([^\]]+)\]\(([^)]+)\)|\{([^}]+)\}/g
  let last = 0
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > last) parts.push(text.slice(last, index))
    if (match[1]) {
      const external = /^https?:/.test(match[2])
      parts.push(
        <a
          key={index}
          href={match[2]}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={`font-medium text-white underline decoration-transparent decoration-1 underline-offset-[0.2em] transition-[text-decoration-color] duration-150 ease-out hover:decoration-white/50 ${focusRing}`}
        >
          {match[1]}
        </a>,
      )
    } else {
      const options = match[3].split("|")
      parts.push(options.find((o) => o === "Software designer") ?? options[0])
    }
    last = index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

/** Display names where the panel's wording differs from the timeline entry. */
const DISPLAY_NAMES: Record<string, string> = {
  "Umi Language Learning App": "Umi Language Learning",
  "University of Hawai'i Esports": "University of Hawaiʻi Esports",
}

function AboutSection({ title, children }: { title: string; children: React.ReactNode }) {
  const id = `home-panel-${title.toLowerCase()}`
  return (
    <section aria-labelledby={id} className="grid grid-cols-[5.5rem_1fr] gap-x-4">
      <h3 id={id} className="text-[13px] leading-[1.7] text-white/90">
        {title}
      </h3>
      <ul className="flex flex-col text-[13px] leading-[1.7] text-white/55">{children}</ul>
    </section>
  )
}

function AboutContent() {
  const { extendedBio, aboutSections, timeline } = portfolioData
  const linkFor = (name: string) => timeline.find((item) => item.company === name)?.url
  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3.5 text-white/85">
        {extendedBio.split(/\n\s*\n/).map((paragraph, i) => (
          <p key={i}>
            <RichText text={paragraph.trim()} />
          </p>
        ))}
      </div>
      <AboutSection title="Experience">
        {aboutSections.experience.map((name) => {
          const url = linkFor(name)
          const label = DISPLAY_NAMES[name] ?? name
          return (
            <li key={name}>
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`hover:text-white ${focusRing}`}
                >
                  {label}
                </a>
              ) : (
                label
              )}
            </li>
          )
        })}
      </AboutSection>
      <AboutSection title="Expertise">
        {aboutSections.expertise.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </AboutSection>
      <AboutSection title="Features">
        {aboutSections.features.map(({ name, url }) => (
          <li key={name}>
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={`hover:text-white ${focusRing}`}
              >
                {name}
              </a>
            ) : (
              name
            )}
          </li>
        ))}
      </AboutSection>
    </div>
  )
}

/* ---------- Writing ---------- */

function formatDate(date: string | null) {
  if (!date) return ""
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
}

function WritingContent() {
  const { data, error, isLoading } = useSWR<{ posts: NotionWritingPost[] }>(
    "/api/writing",
    writingFetcher,
    { revalidateOnFocus: false },
  )

  if (isLoading) {
    return (
      <ul className="flex flex-col gap-1" aria-busy="true" aria-label="Loading writing">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className="flex justify-between gap-3 py-2">
            <span className="h-3.5 w-3/5 animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
            <span className="h-3.5 w-16 animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
          </li>
        ))}
      </ul>
    )
  }

  const posts = data?.posts ?? []
  if (error || posts.length === 0) {
    return (
      <p className="text-white/60">
        {error ? "Writing couldn’t load right now." : "Nothing published yet."}
      </p>
    )
  }

  return (
    <ul className="flex flex-col">
      {posts.map((post) => (
        <li key={post.id}>
          <Link
            href={`/writing/${post.slug}?from=home`}
            className={`group -mx-2 flex items-baseline justify-between gap-3 px-2 py-2 hover:bg-white/5 ${focusRing}`}
          >
            <span className="min-w-0 text-white/90 group-hover:text-white">{post.title}</span>
            <span className="shrink-0 text-[13px] text-white/45 tabular-nums">{formatDate(post.date)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Panel ---------- */

/** A link at the bottom of a panel to the full page, where there is one worth sending people to. */
const MORE: Partial<Record<HomeView, { href: string; label: string }>> = {
  writing: { href: "/writing", label: "All writing" },
}

/**
 * A small floating panel for About and Writing. It covers only part of the
 * sky (a card on the right on larger screens, a sheet from the bottom on
 * phones), so the homepage stays visible behind it. Escape, the close button
 * or a click outside closes it.
 */
export function HomePanel() {
  const view = useHomeView()
  const reduceMotion = useReducedMotion()
  const close = () => setHomeView(null)
  const more = view ? MORE[view] : undefined

  return (
    <Dialog.Root open={view !== null} onOpenChange={(open) => !open && close()} modal={false}>
      <AnimatePresence>
        {view && (
          <Dialog.Portal forceMount>
            <Dialog.Content
              forceMount
              asChild
              id={PANEL_ID}
              aria-describedby={undefined}
              onCloseAutoFocus={(event) => {
                // There is no Dialog.Trigger, so return focus to the About /
                // Writing link ourselves, unless focus already moved elsewhere.
                event.preventDefault()
                const active = document.activeElement
                if (active && active !== document.body) return
                document
                  .querySelector<HTMLElement>(`[${TRIGGER_ATTR}="${lastOpenedHomeView()}"]`)
                  ?.focus()
              }}
              onInteractOutside={(event) => {
                // The About / Writing links toggle the panel themselves.
                const target = event.target as Element | null
                if (target?.closest(`[${TRIGGER_ATTR}]`)) event.preventDefault()
              }}
            >
              <motion.div
                key="panel"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 16, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 12, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.19, 1, 0.22, 1] }}
                className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex max-h-[70svh] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0c1330]/85 font-display text-[15px] leading-[1.55] text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)] backdrop-blur-xl md:inset-x-auto md:top-[max(1.5rem,min(3rem,4vw))] md:right-[max(1.5rem,min(3rem,4vw))] md:bottom-auto md:max-h-[min(640px,calc(100svh-2*max(1.5rem,min(3rem,4vw))))] md:w-[clamp(320px,26vw,400px)]"
              >
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] py-3 pr-3 pl-5">
                  <Dialog.Title className="text-[15px] font-semibold">{TITLES[view]}</Dialog.Title>
                  <Dialog.Close
                    aria-label="Close"
                    className={`grid size-8 cursor-pointer place-items-center text-white/60 hover:bg-white/10 hover:text-white ${focusRing} rounded-full`}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </Dialog.Close>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-5">
                  {view === "about" ? <AboutContent /> : <WritingContent />}
                  {more && (
                    <Link
                      href={more.href}
                      className={`mt-6 inline-flex items-center gap-0.5 text-[14px] font-medium text-[#8d9be0] hover:text-[#b4c0f0] ${focusRing}`}
                    >
                      {more.label}
                      <ChevronRight className="size-[1.1em]" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
