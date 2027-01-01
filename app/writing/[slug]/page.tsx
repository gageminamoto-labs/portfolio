import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import { Page } from "@/components/terminal/page"
import { Leader, Rows, Section, roomFor } from "@/components/terminal/row"
import { Blocks } from "@/components/writing/blocks"
import { JsonLd, articleJsonLd } from "@/lib/json-ld"
import { fetchPostBlocks, isWritingConfigured, resolveWritingPostBySlug } from "@/lib/notion"
import { listPublishedPosts } from "@/lib/public-routes"
import { pageMetadata } from "@/lib/site"
import { formatFullDate, getPosts, toEntries } from "@/lib/writing"

export const revalidate = 600
// Slugs published after the last build render on first request, then cache.
// A slug that is not found yet is only cached for one revalidate window.
export const dynamicParams = true

const resolvePost = cache(resolveWritingPostBySlug)

interface ArticlePageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const posts = await listPublishedPosts()
  return posts.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params
  if (!isWritingConfigured()) return { title: "Not Found" }
  const { post } = await resolvePost(slug)
  if (!post) return { title: "Not Found" }
  return pageMetadata({
    title: `${post.title} | Gage Minamoto`,
    socialTitle: post.title,
    path: `/writing/${post.slug}`,
    article: { date: post.date },
  })
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params
  if (!isWritingConfigured()) notFound()
  const { post } = await resolvePost(slug)
  if (!post) notFound()
  const [blocks, posts] = await Promise.all([fetchPostBlocks(post.id), getPosts()])

  // The next two older articles, starting over from the newest after the last.
  const index = posts.findIndex(({ id }) => id === post.id)
  const nextPosts = [...posts.slice(index + 1), ...posts.slice(0, Math.max(0, index))].slice(0, 2)

  return (
    <>
      <JsonLd data={articleJsonLd(post)} />
      <Page path={[{ label: "NOTES", href: "/writing" }]}>
        <article>
          <header className="row" style={post.date ? roomFor(formatFullDate(post.date)) : undefined}>
            <h1 className="name">{post.title}</h1>{" "}
            {post.date && (
              <Leader>
                <time dateTime={post.date}>{formatFullDate(post.date)}</time>
              </Leader>
            )}
          </header>
          {blocks.length > 0 ? <Blocks blocks={blocks} /> : <p>Nothing written here yet.</p>}
        </article>
        {nextPosts.length > 0 && (
          <Section title="KEEP READING">
            <Rows entries={toEntries(nextPosts)} />
          </Section>
        )}
      </Page>
    </>
  )
}
