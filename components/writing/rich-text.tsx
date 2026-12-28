import type { RichTextItemResponse } from "@notionhq/client/build/src/api-endpoints"
import type { ReactNode } from "react"
import { Link } from "@/components/terminal/link"
import { SITE_URL } from "@/lib/site"

/** Links to our own site stay in the site. */
function toLocal(href: string): string {
  const url = URL.canParse(href) ? new URL(href) : null
  const own = url?.hostname.replace(/^www\./, "") === new URL(SITE_URL).hostname
  return url && own ? `${url.pathname}${url.search}${url.hash}` : href
}

export function RichText({ items }: { items: RichTextItemResponse[] }) {
  return items.map((item, index) => {
    const { bold, italic, strikethrough, underline, code } = item.annotations
    let content: ReactNode = item.plain_text
    if (code) content = <code>{content}</code>
    if (bold) content = <strong>{content}</strong>
    if (italic) content = <em>{content}</em>
    if (strikethrough) content = <s>{content}</s>
    if (underline) content = <u>{content}</u>
    return item.href ? (
      <Link key={index} href={toLocal(item.href)}>
        {content}
      </Link>
    ) : (
      <span key={index}>{content}</span>
    )
  })
}
