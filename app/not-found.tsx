import type { Metadata } from "next"
import { Page } from "@/components/terminal/page"
import { Rows, Section } from "@/components/terminal/row"
import { Snake } from "@/components/terminal/snake"

export const metadata: Metadata = { title: "Page not found | Gage Minamoto" }

export default function NotFound() {
  return (
    <Page path={[{ label: "404" }]} footer={false}>
      <Snake message="Page not found." />
      <Section title="OR GO TO">
        <Rows
          entries={[
            { name: "Home", url: "/", detail: "start over" },
            { name: "About", url: "/about", detail: "who I am" },
            { name: "Writing", url: "/writing", detail: "all posts" },
          ]}
        />
      </Section>
    </Page>
  )
}
