import { Page } from "@/components/terminal/page"
import { Rows, Section } from "@/components/terminal/row"
import { Snake } from "@/components/terminal/snake"
import { listPublishedPosts } from "@/lib/public-routes"
import { toEntries } from "@/lib/writing"

export default async function ArticleNotFound() {
  const posts = await listPublishedPosts()
  return (
    <Page path={[{ label: "NOTES", href: "/writing" }, { label: "404" }]} footer={false}>
      <Snake message="Article not found." />
      <Section title="OR GO TO">
        <Rows
          entries={[
            { name: "Notes", url: "/writing", detail: posts.length ? `${posts.length} notes` : "all notes" },
            ...toEntries(posts.slice(0, 2)),
          ]}
        />
      </Section>
    </Page>
  )
}
