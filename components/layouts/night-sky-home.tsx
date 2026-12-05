import { BioLink } from "@/components/home/bio-link"
import { FooterTicker, type LatestPost } from "@/components/home/footer-ticker"
import { HomePanel, PanelLink } from "@/components/home/home-panel"
import { Starfield } from "@/components/home/starfield"
import { NightSkyHeader } from "@/components/layouts/night-sky-header"
import { FLUID_TYPE, PAGE_PADDING_BOTTOM, PAGE_PADDING_TOP, PAGE_PADDING_X } from "@/lib/night-sky"
import type { LatestActivity } from "@/lib/activity-kinds"
import type { GitHubWeek } from "@/lib/github-activity"
import { portfolioData } from "@/lib/portfolio-data"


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
  const { socials, email, projects } = portfolioData
  const building = projects.find((p) => p.status === "building")?.name
  const workingOn = linearWork
    ? `Working on ${linearWork}`
    : building
      ? `Building ${building}`
      : null
  const twitter = socials.find((s) => s.platform === "twitter")
  const linkedin = socials.find((s) => s.platform === "linkedin")
  // Ways to reach me, written into the sentence as "on Twitter, LinkedIn, or by email".
  const contacts = [
    twitter && { href: twitter.url, label: "Twitter", prefix: "on " },
    linkedin && { href: linkedin.url, label: "LinkedIn", prefix: twitter ? "" : "on " },
    email && { href: `mailto:${email}`, label: "email", prefix: "by " },
  ].filter((c): c is { href: string; label: string; prefix: string } => Boolean(c))

  return (
    <div data-night-sky className="relative isolate z-10 min-h-svh overflow-hidden bg-gradient-to-b from-[#090d1c] to-[#111e4e] font-display text-white">
      {/* Sky: stars, then a fade from the top so the upper sky stays darker. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <Starfield />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#0a0e1e_0%,rgba(10,14,30,0.3)_30.6%,rgba(10,14,30,0)_61.2%)]" />
      </div>

      <main
        id="main-content"
        className={`${FLUID_TYPE} ${PAGE_PADDING_X} ${PAGE_PADDING_TOP} ${PAGE_PADDING_BOTTOM} flex min-h-svh flex-col justify-between gap-[4em]`}
      >
        <div className="load-fade">
          <NightSkyHeader home />
        </div>

        <section aria-label="About" className="flex flex-col gap-[2em] leading-[1.6]">
          <div className="flex max-w-[34em] flex-col gap-[1.6em]">
            <p className="load-fade [--i:1]">
              Software designer building at{" "}
              <BioLink href="https://negi.studio/">Negi</BioLink>{" "}
              <br className="max-md:hidden" />
              and growing Hawaiʻi’s local design community.
            </p>
            <p className="load-fade [--i:2]">
              In my free time I build things like{" "}
              <BioLink href="https://mizen.recipes" star={0}>Mizen</BioLink>,{" "}
              <BioLink href="https://www.negi.studio/side-tracked" star={1}>Side Tracked</BioLink>,{" "}
              <br className="max-md:hidden" />
              <BioLink href="https://www.negi.studio/design-talk-story" star={2}>Design Talk Story</BioLink>,{" "}
              <BioLink href="https://www.glaze.app/app/posture-s0bCFQ" star={3}>Posture</BioLink>, and{" "}
              <BioLink href="https://yahtzee-score-card.vercel.app/" star={4}>Yahtzee scorecard</BioLink>.
            </p>
          </div>
          {/* Styled like the paragraphs above, links bold like theirs; the links keep the blue. */}
          <p className="load-fade max-w-[34em] text-pretty [--i:3] [&_a]:font-semibold [&_a]:text-[#667cd2] [&_button]:font-semibold [&_button]:text-[#667cd2]">
            Learn more <PanelLink view="about">about me</PanelLink>, read my{" "}
            <PanelLink view="writing">writing</PanelLink>
            {contacts.length > 0 && (
              <>
                , <br className="max-md:hidden" />
                or say hi{" "}
                {contacts.map((contact, i) => (
                  <span key={contact.label}>
                    {i > 0 && (i === contacts.length - 1 ? (contacts.length > 2 ? ", or " : " or ") : ", ")}
                    {contact.prefix}
                    <SocialLink href={contact.href}>{contact.label}</SocialLink>
                  </span>
                ))}
              </>
            )}
            .
          </p>
        </section>

        <footer className="load-fade [--i:4]">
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
