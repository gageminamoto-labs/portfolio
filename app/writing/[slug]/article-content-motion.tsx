"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { BackLink } from "@/components/back-link"
import { BlocksRenderer } from "@/components/writing/blocks-renderer"
import { TableOfContents } from "@/components/writing/table-of-contents"
import { ArticleFooter } from "@/components/writing/article-footer"
import type { NotionBlock, NotionWritingPost } from "@/lib/notion"
import { fadeUp, noMotion, stagger } from "@/lib/animations"
import { NightSkyHeader } from "@/components/layouts/night-sky-header"
import { FLUID_TYPE, PAGE_PADDING_BOTTOM, PAGE_PADDING_TOP, PAGE_PADDING_X } from "@/lib/night-sky"
import { ArticleActions } from "./article-actions"

// Read `from` on the client so the article HTML stays cacheable.
function ArticleBackLink() {
  const backToHome = useSearchParams().get("from") === "home"
  return (
    <BackLink href={backToHome ? "/" : "/writing"}>
      {backToHome ? "Home" : "Writing"}
    </BackLink>
  )
}

interface ArticleContentMotionProps {
  post: NotionWritingPost
  formattedDate: string | null
  articleBlocks: NotionBlock[]
  headings: { id: string; text: string; level: 1 | 2 | 3 }[]
  prevPost: NotionWritingPost | null
  nextPost: NotionWritingPost | null
}

export function ArticleContentMotion({
  post,
  formattedDate,
  articleBlocks,
  headings,
  prevPost,
  nextPost,
}: ArticleContentMotionProps) {
  const shouldReduceMotion = useReducedMotion()
  const item = shouldReduceMotion ? noMotion : fadeUp

  return (
    <motion.div
      variants={shouldReduceMotion ? undefined : stagger}
      initial="hidden"
      animate="show"
      // The prev/next card peeks up from the bottom edge, so it gets no bottom padding.
      className={`${FLUID_TYPE} ${PAGE_PADDING_X} ${PAGE_PADDING_TOP} ${prevPost || nextPost ? "" : PAGE_PADDING_BOTTOM} flex min-h-svh flex-col gap-[3em]`}
    >
      <motion.div variants={item}>
        <NightSkyHeader />
      </motion.div>

      {/* The article sits in the middle of the page; on wide screens the
          contents list hangs off to its right. */}
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,36rem)_minmax(0,1fr)] xl:items-start xl:gap-16">
        <motion.main id="main-content" variants={item} className="mx-auto w-full min-w-0 max-w-[36rem] xl:col-start-2">
          <header className="mb-12 flex flex-col gap-[0.75em]">
            <nav className="mb-[0.5em] flex items-center justify-between">
              <Suspense fallback={<BackLink href="/writing">Writing</BackLink>}>
                <ArticleBackLink />
              </Suspense>
              <ArticleActions />
            </nav>
            <h1 className="text-[1.5em] font-semibold leading-[1.2] tracking-tight [text-wrap:balance]">{post.title}</h1>
            {post.date && formattedDate && (
              <time dateTime={post.date} className="text-[0.75em] text-muted-foreground">
                {formattedDate}
              </time>
            )}
          </header>

          {headings.length > 0 && (
            <div className="xl:hidden">
              <TableOfContents headings={headings} variant="collapsible" />
            </div>
          )}
          {articleBlocks.length > 0 ? (
            <article>
              <BlocksRenderer blocks={articleBlocks} />
            </article>
          ) : (
            <p className="text-base text-muted-foreground">This article does not have any published content yet.</p>
          )}
          {(prevPost || nextPost) && <ArticleFooter prevPost={prevPost} nextPost={nextPost} />}
        </motion.main>
        {headings.length > 0 && (
          <motion.aside variants={item} className="hidden max-w-[15rem] xl:sticky xl:top-12 xl:col-start-3 xl:block">
            <TableOfContents headings={headings} variant="list" />
          </motion.aside>
        )}
      </div>
    </motion.div>
  )
}
