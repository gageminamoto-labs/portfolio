import { getEarlyDesignResources } from "@/lib/notion"
import { listPublishedPosts } from "@/lib/public-routes"
import type { SearchEntry } from "@/lib/terminal/search-index"

export const revalidate = 600

/** The parts of the search index that live in Notion. */
export async function GET() {
  const [posts, resources] = await Promise.all([listPublishedPosts(), getEarlyDesignResources()])
  const entries: SearchEntry[] = [
    ...posts.map(({ title, slug }) => ({ title, href: `/writing/${slug}`, kind: "writing" })),
    ...resources.flatMap(({ title, url }) => (url ? [{ title, href: url, kind: "reading" }] : [])),
  ]
  return Response.json({ entries })
}
