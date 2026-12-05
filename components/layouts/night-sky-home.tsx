import Image from "next/image"
import { FooterTicker, type LatestPost } from "@/components/home/footer-ticker"
import { HomePanel, PanelLink } from "@/components/home/home-panel"
import { OnlineDot } from "@/components/home/online-dot"
import { Starfield } from "@/components/home/starfield"
import type { LatestActivity } from "@/lib/activity-kinds"
import type { GitHubWeek } from "@/lib/github-activity"
import { portfolioData } from "@/lib/portfolio-data"

/* Designed at 1920×1080 with 24px type. Everything below is sized in em off
 * one fluid font size, so the page keeps those proportions: 24px on large
 * screens, easing down to 17px on phones. */
const FLUID_TYPE = "text-[clamp(17px,calc(6px+0.9375vw),24px)]"

function BioLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-sm font-semibold text-white underline decoration-transparent decoration-1 underline-offset-[0.2em] transition-[text-decoration-color] duration-150 ease-out hover:decoration-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1530]"
    >
      {children}
    </a>
  )
}

function SocialLink({ href, children }: { href: string; children: React.ReactNode }) {
  const external = !href.startsWith("mailto:")
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="rounded-sm transition-colors duration-150 ease-out hover:text-[#97a7e8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#667cd2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1530]"
    >
      {children}
    </a>
  )
}

export function NightSkyHome({
  activity,
  githubWeek,
  latestPost,
  linearWork,
}: {
  activity: LatestActivity
  githubWeek: GitHubWeek | null
  latestPost: LatestPost | null
  /** Title of the in-progress Linear issue to show, if any. */
  linearWork: string | null
}) {
  const { name, socials, email, projects } = portfolioData
  const building = projects.find((p) => p.status === "building")?.name
  const workingOn = linearWork
    ? `Working on ${linearWork}`
    : building
      ? `Currently building ${building}`
      : null
  const twitter = socials.find((s) => s.platform === "twitter")
  const linkedin = socials.find((s) => s.platform === "linkedin")

  return (
    <div data-night-sky className="relative isolate z-10 min-h-svh overflow-hidden bg-gradient-to-b from-[#090d1c] to-[#111e4e] font-display text-white">
      {/* Sky: stars, then a fade from the top so the upper sky stays darker. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <Starfield />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#0a0e1e_0%,rgba(10,14,30,0.3)_30.6%,rgba(10,14,30,0)_61.2%)]" />
      </div>

      <main
        id="main-content"
        className={`${FLUID_TYPE} flex min-h-svh flex-col justify-between gap-[4em] px-[max(1.5em,min(3em,4vw))] pt-[max(2em,calc(env(safe-area-inset-top)+1.5em),min(3em,4vw))] pb-[max(2em,calc(env(safe-area-inset-bottom)+1.5em),min(3em,4vw))]`}
      >
        <header className="flex items-center gap-[0.5em]">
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
            <h1 className="font-semibold">{name}</h1>
            <p>Designer @ Negi Studio</p>
          </div>
        </header>

        <section aria-label="About" className="flex flex-col gap-[2em] leading-[1.6]">
          <div className="flex max-w-[34em] flex-col gap-[1.6em]">
            <p>
              Software designer building at{" "}
              <BioLink href="https://negi.studio/">Negi</BioLink>{" "}
              <br className="max-md:hidden" />
              and growing Hawaiʻi’s local design community.
            </p>
            <p>
              In my free time I build things like{" "}
              <BioLink href="https://mizen.recipes">Mizen</BioLink>,{" "}
              <BioLink href="https://www.negi.studio/side-tracked">Side Tracked</BioLink>,{" "}
              <br className="max-md:hidden" />
              <BioLink href="https://www.negi.studio/design-talk-story">Design Talk Story</BioLink>,{" "}
              <BioLink href="https://www.glaze.app/app/posture-s0bCFQ">Posture</BioLink>, and{" "}
              <BioLink href="https://yahtzee-score-card.vercel.app/">Yahtzee scorecard</BioLink>.
            </p>
          </div>
          <p className="font-medium leading-normal text-[#667cd2]">
            <PanelLink view="about">About</PanelLink>
            {", "}
            <PanelLink view="writing">Writing</PanelLink>
            {", "}
            {twitter && <SocialLink href={twitter.url}>Twitter</SocialLink>}
            {", "}
            {linkedin && <SocialLink href={linkedin.url}>Linkedin</SocialLink>}
            {email && (
              <>
                {", "}
                <SocialLink href={`mailto:${email}`}>Email</SocialLink>
              </>
            )}
          </p>
        </section>

        <footer>
          <FooterTicker
            activity={activity}
            githubWeek={githubWeek}
            latestPost={latestPost}
            workingOn={workingOn}
          />
        </footer>
      </main>
      <HomePanel />
    </div>
  )
}
