import { Page } from "@/components/terminal/page"
import { Rows, Section } from "@/components/terminal/row"
import { Snake } from "@/components/terminal/snake"
import { listPublishedPosts } from "@/lib/public-routes"
import { toEntries } from "@/lib/writing"

export default async function ArticleNotFound() {
  const posts = await listPublishedPosts()
  return (
    <Page path={[{ label: "WRITING", href: "/writing" }, { label: "404" }]} footer={false}>
      <Snake message="Article not found." />
      <Section title="OR GO TO">
        <Rows
          entries={[
            { name: "Writing", url: "/writing", detail: posts.length ? `${posts.length} posts` : "all posts" },
            ...toEntries(posts.slice(0, 2)),
          ]}
        />
      </Section>
    </Page>
  )
}
