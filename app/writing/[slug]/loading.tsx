import { BackLink } from "@/components/back-link"
import { NightSkyHeader } from "@/components/layouts/night-sky-header"
import { FLUID_TYPE, PAGE_PADDING_BOTTOM, PAGE_PADDING_TOP, PAGE_PADDING_X } from "@/lib/night-sky"
import { ArticleActions } from "./article-actions"

export default function LoadingArticle() {
  return (
    <div
      data-no-markdown
      className={`${FLUID_TYPE} ${PAGE_PADDING_X} ${PAGE_PADDING_TOP} ${PAGE_PADDING_BOTTOM} flex min-h-svh flex-col gap-[3em]`}
    >
      <NightSkyHeader />
      <main id="main-content" className="mx-auto w-full min-w-0 max-w-[36rem]">
        <header className="mb-12 flex flex-col gap-[0.75em]">
          <nav className="mb-[0.5em] flex items-center justify-between">
            <BackLink href="/writing">Writing</BackLink>
            <ArticleActions />
          </nav>
          <div className="h-[1.5em] w-4/5 animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
          <div className="h-[0.75em] w-[6em] animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
        </header>
        <div className="space-y-5" aria-busy="true" aria-label="Loading article">
          <div className="h-7 w-full animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
          <div className="h-7 w-5/6 animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
          <div className="h-7 w-4/5 animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
        </div>
      </main>
    </div>
  )
}
