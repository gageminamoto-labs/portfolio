import { fetchCachedAllPosts, isWritingConfigured, type NotionWritingPost } from "@/lib/notion"
import type { Entry } from "@/lib/portfolio-data"

/**
 * Every article, newest first. While building, a Notion outage gives an empty list so the site still deploys.
 * Afterwards the error is passed on, so visitors keep the last good copy of the page.
 */
export async function getPosts(): Promise<NotionWritingPost[]> {
  if (!isWritingConfigured()) return []
  try {
    const posts = await fetchCachedAllPosts()
    return posts.toSorted((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
  } catch (error) {
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error
    console.error("[writing] Failed to list posts:", error instanceof Error ? error.message : error)
    return []
  }
}

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(date))

/** "Oct 17, 2026" */
export const formatFullDate = (date: string) => format(date, { month: "short", day: "numeric", year: "numeric" })

/** One dotted line per article, dated "Oct 17". */
export const toEntries = (posts: NotionWritingPost[]): Entry[] =>
  posts.map(({ title, slug, date }) => ({
    name: title,
    url: `/writing/${slug}`,
    detail: date ? format(date, { month: "short", day: "numeric" }) : "",
  }))
