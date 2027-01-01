import type { Metadata } from "next"
import { DraftLine } from "@/components/terminal/draft-line"
import { Page } from "@/components/terminal/page"
import { Rows, Section } from "@/components/terminal/row"
import { getEarlyDesignResources } from "@/lib/notion"
import { PUBLIC_PAGES, pageMetadata } from "@/lib/site"
import { getPosts, toEntries } from "@/lib/writing"

export const revalidate = 600

export const metadata: Metadata = pageMetadata({
  title: "Notes | Gage Minamoto",
  socialTitle: "Notes",
  description: PUBLIC_PAGES.writing.description,
  path: PUBLIC_PAGES.writing.path,
})

export default async function WritingPage() {
  const [posts, resources] = await Promise.all([getPosts(), getEarlyDesignResources()])
  const years = Map.groupBy(posts, ({ date }) => date?.slice(0, 4) ?? "UNDATED")
  return (
    <Page path={[{ label: "NOTES" }]}>
      {[...years].map(([year, group]) => (
        <Section key={year} title={year}>
          <Rows stacked entries={toEntries(group)} />
        </Section>
      ))}
      {posts.length === 0 && (
        <section>
          <p>Nothing published yet.</p>
          <DraftLine />
        </section>
      )}
      <Section title="RESOURCES">
        <Rows
          stacked
          entries={[
            { name: "Early design resources", url: PUBLIC_PAGES.earlyDesign.path, detail: `${resources.length} links` },
          ]}
        />
      </Section>
    </Page>
  )
}
