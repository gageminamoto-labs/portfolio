"use client"

import Link from "next/link"
import useSWR from "swr"
import { motion, useReducedMotion } from "framer-motion"
import { NightSkyHeader } from "@/components/layouts/night-sky-header"
import { fadeUp, noMotion, stagger } from "@/lib/animations"
import type { NotionWritingPost } from "@/lib/notion"
import { FLUID_TYPE, PAGE_PADDING_BOTTOM, PAGE_PADDING_TOP, PAGE_PADDING_X } from "@/lib/night-sky"

async function fetcher(url: string) {
  const response = await fetch(url)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data?.error ?? "Failed to fetch writing posts")
  }

  return data
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
})

function formatDate(dateStr: string | null): string {
  if (!dateStr) return ""
  return dateFormatter.format(new Date(dateStr))
}

function getTimeGroup(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()

  const startOfWeek = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())
  startOfWeek.setHours(0, 0, 0, 0)

  if (date >= startOfWeek) return "This week"

  if (
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  )
    return "This month"

  if (date.getFullYear() === now.getFullYear()) return "Earlier this year"

  return String(date.getFullYear())
}

function groupPosts(
  posts: NotionWritingPost[]
): { label: string; posts: NotionWritingPost[] }[] {
  const groups: Map<string, NotionWritingPost[]> = new Map()
  const undated: NotionWritingPost[] = []

  for (const post of posts) {
    if (!post.date) {
      undated.push(post)
      continue
    }
    const label = getTimeGroup(post.date)
    const group = groups.get(label)
    if (group) {
      group.push(post)
    } else {
      groups.set(label, [post])
    }
  }

  const result = Array.from(groups, ([label, posts]) => ({ label, posts }))
  if (undated.length > 0) {
    result.push({ label: "Undated", posts: undated })
  }
  return result
}

/* Rows read like the homepage's links: white titles that pick up a soft
 * underline on hover, with the date in the night-sky blue. */
const ROW =
  "group flex items-baseline justify-between gap-[1em] rounded-sm py-[0.35em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0d1530]"
const TITLE =
  "underline decoration-transparent decoration-1 underline-offset-[0.2em] transition-[text-decoration-color] duration-150 ease-out [text-wrap:pretty] group-hover:decoration-white/50 group-focus-visible:decoration-white/50"
const META = "shrink-0 text-muted-foreground tabular-nums"

function SkeletonRow() {
  return (
    <div className="flex items-center justify-between gap-[1em] py-[0.35em]">
      <div className="h-[1em] w-3/5 animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
      <div className="h-[1em] w-[3em] animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
    </div>
  )
}

function Row({ href, title, date }: { href: string; title: string; date?: string | null }) {
  return (
    <li>
      <Link href={href} className={ROW}>
        <span className={TITLE}>{title}</span>
        {date && (
          <time dateTime={date} className={META}>
            {formatDate(date)}
          </time>
        )}
      </Link>
    </li>
  )
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-[0.4em]">
      <h2 className="font-medium text-muted-foreground">{label}</h2>
      <ul className="flex flex-col">{children}</ul>
    </section>
  )
}

interface WritingListProps {
  initialPosts?: NotionWritingPost[]
}

export function WritingList({ initialPosts }: WritingListProps) {
  const shouldReduceMotion = useReducedMotion()
  const item = shouldReduceMotion ? noMotion : fadeUp

  const { data, error, isLoading } = useSWR<{ posts: NotionWritingPost[] }>(
    "/api/writing",
    fetcher,
    {
      revalidateOnFocus: false,
      fallbackData: initialPosts ? { posts: initialPosts } : undefined,
    }
  )
  const isPending = isLoading && !data
  const hasError = Boolean(error && !data)
  const posts = data?.posts ?? []
  const groups = groupPosts(posts)

  return (
    <motion.main
      id="main-content"
      className={`${FLUID_TYPE} ${PAGE_PADDING_X} ${PAGE_PADDING_TOP} ${PAGE_PADDING_BOTTOM} flex min-h-svh flex-col gap-[4em]`}
      variants={shouldReduceMotion ? undefined : stagger}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={item}>
        <NightSkyHeader />
      </motion.div>

      <motion.div variants={item} className="mx-auto flex w-full max-w-[34em] flex-col gap-[2.5em] leading-[1.6]">
        <h1 className="font-semibold">Writing</h1>

        <Group label="Resources">
          <Row href="/early-design" title="Early design resources" />
        </Group>

        {isPending && (
          <div className="flex flex-col" aria-busy="true" aria-label="Loading posts…">
            {[0, 1, 2, 3, 4].map((i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        )}

        {hasError && <p className="text-muted-foreground">Could not load writing posts.</p>}

        {!isPending && !hasError && posts.length === 0 && (
          <p className="text-muted-foreground">No articles yet.</p>
        )}

        {!isPending &&
          !hasError &&
          groups.map((group) => (
            <Group key={group.label} label={group.label}>
              {group.posts.map((post) => (
                <Row key={post.id} href={`/writing/${post.slug}`} title={post.title} date={post.date} />
              ))}
            </Group>
          ))}
      </motion.div>
    </motion.main>
  )
}
