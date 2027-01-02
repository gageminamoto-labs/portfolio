import type { Metadata } from "next"
import { Page } from "@/components/terminal/page"
import { Section } from "@/components/terminal/row"
import { HeatMap, MonthChart, Receipt } from "@/components/terminal/shipped"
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
      {/* The Markdown version can't draw tables. The receipt below has the same projects and totals. */}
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
    </Page>
  )
}
