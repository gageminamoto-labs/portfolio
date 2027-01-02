import type { Metadata } from "next"
import { Link } from "@/components/terminal/link"
import { Page } from "@/components/terminal/page"
import { Rows, Section } from "@/components/terminal/row"
import { JsonLd, siteJsonLd } from "@/lib/json-ld"
import { portfolioData } from "@/lib/portfolio-data"
import { SITE_DESCRIPTION, SITE_NAME, pageMetadata } from "@/lib/site"
import { getPosts, toEntries } from "@/lib/writing"

export const revalidate = 600

export const metadata: Metadata = pageMetadata({ title: `${SITE_NAME}, Designer`, description: SITE_DESCRIPTION, path: "/" })

export default async function HomePage() {
  const posts = await getPosts()
  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <Page
        intro={
          <div className="stack">
            <p>
              Software designer building at <Link href="https://negi.studio">Negi</Link> and growing Hawai&apos;i&apos;s{" "}
              <Link href="https://piiku.co/">local design community</Link>.
            </p>
            <p>
              See what I <Link href="/2026">shipped in 2026</Link>.
            </p>
          </div>
        }
      >
        <Section title="PROJECTS">
          <Rows stacked entries={portfolioData.projects} />
        </Section>
        {posts.length > 0 && (
          <Section title="NOTES">
            <Rows stacked entries={toEntries(posts.slice(0, 5))} />
          </Section>
        )}
      </Page>
    </>
  )
}
