import type { Metadata } from "next"
import { MonthChart } from "@/components/terminal/month-chart"
import { Page } from "@/components/terminal/page"
import { Section } from "@/components/terminal/row"
import { HeatMap, Receipt } from "@/components/terminal/shipped"
import { Views } from "@/components/terminal/views"
import { shippedTotal } from "@/lib/shipped-2026"
import { PUBLIC_PAGES, pageMetadata } from "@/lib/site"

export const metadata: Metadata = pageMetadata({
  title: "Shipped in 2026 | Gage Minamoto",
  socialTitle: "Shipped in 2026",
  description: PUBLIC_PAGES.shipped.description,
  path: PUBLIC_PAGES.shipped.path,
})

export default function ShippedPage() {
  return (
    <Page path={[{ label: "2026" }]}>
      <p>
        {shippedTotal.toLocaleString("en-US")} merged pull requests in 2026.
      </p>
      <Views label="2026 in three views" names={["What I shipped", "Who I built for", "Receipt"]}>
        {/* The Markdown version can't draw tables. The receipt has the same projects and totals. */}
        <div data-no-markdown>
          <Section title="WHAT I SHIPPED">
            <HeatMap />
          </Section>
        </div>
        <Section title="WHO I BUILT FOR">
          <MonthChart />
        </Section>
        <Section title="RECEIPT">
          <Receipt />
        </Section>
      </Views>
    </Page>
  )
}
