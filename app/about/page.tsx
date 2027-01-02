import type { Metadata } from "next"
import { Link } from "@/components/terminal/link"
import { Page } from "@/components/terminal/page"
import { Rows, Section } from "@/components/terminal/row"
import { portfolioData } from "@/lib/portfolio-data"
import { PUBLIC_PAGES, pageMetadata } from "@/lib/site"

export const metadata: Metadata = pageMetadata({
  title: "Info | Gage Minamoto",
  socialTitle: "Info",
  description: PUBLIC_PAGES.about.description,
  path: PUBLIC_PAGES.about.path,
})

export default function AboutPage() {
  const { work, sideProjects, speaking, freeTime } = portfolioData
  return (
    <Page path={[{ label: "INFO" }]}>
      <div className="stack">
        <p>Software designer based in Hawai&apos;i, focused on building everyday products.</p>
        <p>
          I first stepped into design through esports and brand marketing at the{" "}
          <Link href="https://www.hawaii.edu/">University of Hawaiʻi Esports</Link>, then continued at{" "}
          <Link href="https://www.servco.com/">Servco</Link>.
        </p>
        <p>
          I then started <Link href="https://negi.studio/">Negi</Link>, a design studio I co-founded with{" "}
          <Link href="https://www.michellesunnyside.com/">Michelle</Link>, where we design thoughtful software for
          passionate communities. Craft is still rare, but deeply needed. Follow our journey{" "}
          <Link href="https://www.linkedin.com/company/negi-studio/">here</Link>.
        </p>
      </div>
      <Section title="WORK">
        <Rows stacked entries={work} />
      </Section>
      <Section title="SIDE PROJECTS">
        <Rows stacked entries={sideProjects} />
      </Section>
      <Section title="SPEAKING">
        <Rows stacked entries={speaking} />
      </Section>
      <Section title="FREE TIME">
        <Rows stacked entries={freeTime} />
      </Section>
    </Page>
  )
}
