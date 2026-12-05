import type { Metadata, Viewport } from "next"
import { NightSkyHome } from "@/components/layouts/night-sky-home"
import { fetchGitHubWeek, fetchLatestActivity } from "@/lib/github-activity"
import { fetchCurrentLinearWork } from "@/lib/linear"
import { fetchCachedAllPosts, isWritingConfigured } from "@/lib/notion"
import { JsonLd, siteJsonLd } from "@/lib/json-ld"
import { SITE_DESCRIPTION, SITE_NAME, pageMetadata } from "@/lib/site"

export const metadata: Metadata = pageMetadata({
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  path: "/",
})

// The homepage is always the night sky, so the browser chrome matches it.
export const viewport: Viewport = {
  themeColor: "#090d1c",
}

// Recheck the latest GitHub activity every five minutes.
export const revalidate = 300

async function fetchLatestPost() {
  if (!isWritingConfigured()) return null
  try {
    const [post] = await fetchCachedAllPosts()
    return post ? { title: post.title, slug: post.slug } : null
  } catch {
    return null
  }
}

/** When this copy of the page was made (it's remade every five minutes). */
function renderedAt() {
  return Date.now()
}

export default async function Page() {
  const [activity, githubWeek, latestPost, linearWork] = await Promise.all([
    fetchLatestActivity(),
    fetchGitHubWeek(renderedAt()),
    fetchLatestPost(),
    fetchCurrentLinearWork(),
  ])
  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <NightSkyHome
        activity={activity}
        githubWeek={githubWeek}
        latestPost={latestPost}
        linearWork={linearWork}
      />
    </>
  )
}
