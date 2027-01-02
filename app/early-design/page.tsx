import type { Metadata } from "next"
import { Page } from "@/components/terminal/page"
import { Rows, Section } from "@/components/terminal/row"
import { getResourceHost, type EarlyDesignResource } from "@/lib/early-design-resources"
import { getEarlyDesignResources } from "@/lib/notion"
import type { Entry } from "@/lib/portfolio-data"
import { PUBLIC_PAGES, pageMetadata } from "@/lib/site"

export const revalidate = 600

export const metadata: Metadata = pageMetadata({
  title: "Early design resources · Gage Minamoto",
  socialTitle: "Early design resources",
  description: PUBLIC_PAGES.earlyDesign.description,
  path: PUBLIC_PAGES.earlyDesign.path,
})

const toEntry = ({ title, url }: EarlyDesignResource): Entry => ({
  name: title,
  url,
  // The Internet Archive serves files from numbered machines, and "youtube" leaves room for long video titles.
  detail: url ? getResourceHost(url).replace(/^.+\.(archive\.org)$/, "$1").replace(/^youtube\.com$/, "youtube") : "",
})

export default async function EarlyDesignPage() {
  const resources = await getEarlyDesignResources()
  const start = resources.filter(({ note }) => note)
  const more = resources.filter(({ note }) => !note)
  return (
    <Page path={[{ label: "NOTES", href: "/writing" }, { label: "RESOURCES" }]}>
      <p>{PUBLIC_PAGES.earlyDesign.description}</p>
      {start.length > 0 && (
        <Section title="START HERE">
          {start.map((resource) => (
            <div key={resource.title}>
              <Rows stacked entries={[toEntry(resource)]} />
              <p className="note">{resource.note}</p>
            </div>
          ))}
        </Section>
      )}
      {more.length > 0 && (
        <Section title="KEEP GOING">
          <Rows stacked entries={more.map(toEntry)} />
        </Section>
      )}
    </Page>
  )
}
