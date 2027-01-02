import { listPublishedPosts } from "@/lib/public-routes"
import type { SearchEntry } from "@/lib/terminal/search-index"

export const revalidate = 600

/** The notes, which live in Notion. Links on the early design page are left out: they make little sense away from it. */
export async function GET() {
  const posts = await listPublishedPosts()
  const entries: SearchEntry[] = posts.map(({ title, slug }) => ({ title, href: `/writing/${slug}`, kind: "note" }))
  return Response.json({ entries })
}
