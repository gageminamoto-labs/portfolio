import { NightSkyHeader } from "@/components/layouts/night-sky-header"
import { FLUID_TYPE, PAGE_PADDING_BOTTOM, PAGE_PADDING_TOP, PAGE_PADDING_X } from "@/lib/night-sky"

const rows = Array.from({ length: 5 })

export default function LoadingWriting() {
  return (
    <main
      id="main-content"
      data-no-markdown
      className={`${FLUID_TYPE} ${PAGE_PADDING_X} ${PAGE_PADDING_TOP} ${PAGE_PADDING_BOTTOM} flex min-h-svh flex-col gap-[4em]`}
    >
      <NightSkyHeader />
      <div className="mx-auto flex w-full max-w-[34em] flex-col gap-[2.5em] leading-[1.6]">
        <h1 className="font-semibold">Writing</h1>
        <div className="flex flex-col gap-[0.4em]" aria-busy="true" aria-label="Loading posts">
          <div className="h-[1em] w-[5em] animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
          {rows.map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-[1em] py-[0.35em]">
              <div className="h-[1em] w-3/5 animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
              <div className="h-[1em] w-[3em] animate-pulse rounded-sm bg-white/10 motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
