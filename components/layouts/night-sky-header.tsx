import Image from "next/image"
import Link from "next/link"
import { OnlineDot } from "@/components/home/online-dot"
import { portfolioData } from "@/lib/portfolio-data"

/**
 * Avatar, name and title, as at the top of the homepage. On other pages it
 * links back home, and the name is plain text so the page keeps its own h1.
 */
export function NightSkyHeader({ home = false }: { home?: boolean }) {
  const Name = home ? "h1" : "p"
  const content = (
    <>
      <div className="relative size-[2.96em] shrink-0">
        <Image
          src="/images/home-avatar.png"
          alt=""
          width={143}
          height={143}
          priority
          className="size-full rounded-full"
        />
        <OnlineDot />
      </div>
      <div className="flex flex-col leading-[1.2]">
        <Name className="font-semibold">{portfolioData.name}</Name>
        <p>Designer @ Negi Studio</p>
      </div>
    </>
  )
  return (
    <header className="flex items-center">
      {home ? (
        <div className="flex items-center gap-[0.5em]">{content}</div>
      ) : (
        <Link
          href="/"
          aria-label={`${portfolioData.name}, home`}
          className="flex items-center gap-[0.5em] rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0d1530]"
        >
          {content}
        </Link>
      )}
    </header>
  )
}
