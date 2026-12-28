import type { ReactNode } from "react"
import type { NotionBlock } from "@/lib/notion"
import { getEmojiIcon } from "@/lib/notion-icon"
import { getImageTheme, Photo } from "./photo"
import { RichText } from "./rich-text"

const HEADINGS = ["heading_1", "heading_2", "heading_3"]

/** The first heading level used becomes the top one, so levels never skip for screen readers. */
function topHeading(blocks: NotionBlock[]): number {
  return Math.min(3, ...blocks.filter(({ type }) => HEADINGS.includes(type)).map(({ type }) => Number(type.at(-1))))
}

function Block({ block, top }: { block: NotionBlock; top: number }): ReactNode {
  const children = block.children?.length ? <Blocks blocks={block.children} top={top} /> : null

  switch (block.type) {
    case "paragraph": {
      const icon = getEmojiIcon((block as { icon?: unknown }).icon) ?? getEmojiIcon((block.paragraph as { icon?: unknown }).icon)
      if (!icon && !block.paragraph.rich_text.some((item) => item.plain_text.trim())) return children
      return (
        <>
          <p>
            {icon && <span aria-hidden="true">{icon} </span>}
            <RichText items={block.paragraph.rich_text} />
          </p>
          {children}
        </>
      )
    }
    case "heading_1":
    case "heading_2":
    case "heading_3": {
      const level = Number(block.type.at(-1)) - top
      const Heading = (["h2", "h3", "h4"] as const)[Math.max(0, level)]
      const text =
        block.type === "heading_1"
          ? block.heading_1.rich_text
          : block.type === "heading_2"
            ? block.heading_2.rich_text
            : block.heading_3.rich_text
      return (
        <>
          <Heading>
            <RichText items={text} />
          </Heading>
          {children}
        </>
      )
    }
    case "bulleted_list_item":
      return (
        <li>
          <RichText items={block.bulleted_list_item.rich_text} />
          {children}
        </li>
      )
    case "numbered_list_item":
      return (
        <li>
          <RichText items={block.numbered_list_item.rich_text} />
          {children}
        </li>
      )
    case "to_do":
      return (
        <p>
          {block.to_do.checked ? "[x] " : "[ ] "}
          <RichText items={block.to_do.rich_text} />
        </p>
      )
    case "quote":
      return (
        <blockquote>
          <RichText items={block.quote.rich_text} />
          {children}
        </blockquote>
      )
    case "callout": {
      const icon = getEmojiIcon(block.callout.icon)
      return (
        <blockquote>
          {icon && <span aria-hidden="true">{icon} </span>}
          <RichText items={block.callout.rich_text} />
          {children}
        </blockquote>
      )
    }
    case "code":
      return (
        <pre tabIndex={0}>
          <code>{block.code.rich_text.map((item) => item.plain_text).join("")}</code>
        </pre>
      )
    case "image":
      return <Photo block={block} />
    case "toggle":
      return (
        <details>
          <summary>
            <RichText items={block.toggle.rich_text} />
          </summary>
          {children}
        </details>
      )
    case "divider":
      return <hr />
    case "table": {
      const rows = (block.children ?? []).filter((row) => row.type === "table_row")
      return (
        <div className="table-scroll" tabIndex={0} role="group" aria-label="Table">
          <table>
            <tbody>
              {rows.map((row, y) => (
                <tr key={row.id}>
                  {row.table_row.cells.map((cell, x) => {
                    const isColumnHeader = block.table.has_column_header && y === 0
                    const isRowHeader = block.table.has_row_header && x === 0
                    const Cell = isColumnHeader || isRowHeader ? "th" : "td"
                    return (
                      <Cell key={x} scope={isColumnHeader ? "col" : isRowHeader ? "row" : undefined}>
                        <RichText items={cell} />
                      </Cell>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }
    default:
      return children
  }
}

const LISTS: Record<string, "ul" | "ol"> = { bulleted_list_item: "ul", numbered_list_item: "ol" }

/** Turns Notion blocks into the article. Neighboring list items become one list, and light/dark images one photo. */
export function Blocks({ blocks, top = topHeading(blocks) }: { blocks: NotionBlock[]; top?: number }) {
  const output: ReactNode[] = []

  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index]
    const following = blocks[index + 1]
    const List = LISTS[block.type]

    if (List) {
      let end = index
      while (blocks[end + 1]?.type === block.type) end++
      output.push(
        <List key={block.id}>
          {blocks.slice(index, end + 1).map((item) => (
            <Block key={item.id} block={item} top={top} />
          ))}
        </List>
      )
      index = end
      continue
    }

    const theme = getImageTheme(block)
    const nextTheme = following && getImageTheme(following)
    if (block.type === "image" && following?.type === "image" && theme && nextTheme && theme !== nextTheme) {
      const [light, dark] = theme === "light" ? [block, following] : [following, block]
      output.push(<Photo key={block.id} block={light} dark={dark} />)
      index++
      continue
    }

    output.push(<Block key={block.id} block={block} top={top} />)
  }

  return output
}
