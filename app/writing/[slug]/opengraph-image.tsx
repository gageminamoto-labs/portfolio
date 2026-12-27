import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { notFound } from "next/navigation"
import { ImageResponse } from "next/og"
import { isWritingConfigured, resolveWritingPostBySlug } from "@/lib/notion"
import { listPublishedPosts } from "@/lib/public-routes"
import { SITE_NAME } from "@/lib/site"
import { formatFullDate } from "@/lib/writing"

export const revalidate = 600
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "The article's title and date"

export async function generateStaticParams() {
  const posts = await listPublishedPosts()
  return posts.map(({ slug }) => ({ slug }))
}

/** Characters that fit across the card. */
const COLUMNS = 45
const TITLE_COLUMNS = 36

/** Splits a title into lines of about the same length, so a single word is never left alone. */
function balance(title: string): string[] {
  const wrap = (width: number) =>
    title.split(/\s+/).reduce<string[]>((lines, word) => {
      const last = lines.at(-1)
      if (last !== undefined && last.length + 1 + word.length <= width) lines[lines.length - 1] = `${last} ${word}`
      else lines.push(word)
      return lines
    }, [])
  const count = wrap(TITLE_COLUMNS).length
  let width = TITLE_COLUMNS
  while (width > 1 && wrap(width - 1).length === count) width--
  return wrap(width)
}

export default async function ShareImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { post } = isWritingConfigured() ? await resolveWritingPostBySlug(slug) : { post: null }
  if (!post) notFound()

  const [font, grain] = await Promise.all([
    readFile(join(process.cwd(), "app/fonts/jetbrains/JetBrainsMono-Regular.ttf")),
    readFile(join(process.cwd(), "public/grain.png"), "base64"),
  ])
  const name = SITE_NAME.toUpperCase()
  const date = post.date ? formatFullDate(post.date) : "gageminamoto.com"
  const dots = ".".repeat(COLUMNS - name.length - date.length - 2)

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "72px 60px",
          backgroundColor: "#F9F9FA",
          backgroundImage: `url(data:image/png;base64,${grain})`,
          color: "#1C1C1E",
          fontFamily: "JetBrains Mono",
          fontSize: 40,
          lineHeight: "64px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          {balance(post.title).map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        <div style={{ whiteSpace: "pre" }}>{`${name} ${dots} ${date}`}</div>
      </div>
    ),
    { ...size, fonts: [{ name: "JetBrains Mono", data: font, weight: 400 }] }
  )
}
