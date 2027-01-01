import type { CSSProperties, ReactNode } from "react"
import type { Entry } from "@/lib/portfolio-data"
import { Link } from "./link"

const DOTS = ".".repeat(70)

/** Tells a narrow screen how much room the detail needs at the end of the title's last line. */
export const roomFor = (detail: string) => ({ "--detail": [...detail].length }) as CSSProperties

/** The dots and the detail on the right of every line. */
export function Leader({ children }: { children: ReactNode }) {
  return (
    <span className="leader">
      <span className="sr-only">: </span>
      <i aria-hidden="true" data-leader data-no-markdown>
        {DOTS}
      </i>
      <span>{children}</span>
    </span>
  )
}

interface RowsProps {
  entries: Entry[]
  /** For details that are descriptions, not dates or other short facts. Phones put them on their own line. */
  described?: boolean
}

export function Rows({ entries, described = false }: RowsProps) {
  return (
    <ul>
      {entries.map(({ name, url, detail, tag, years }) => (
        <li key={`${name}-${url ?? detail}`} className={described ? "row described" : "row"} style={roomFor(detail)}>
          {/* The spaces aren't drawn. They keep the words apart in the Markdown version. */}
          {years && <span className="years">{years}</span>}{" "}
          <span className="name">{url ? <Link href={url}>{name}</Link> : name}</span>
          {" "}
          {tag && <span className="tag">[{tag}]</span>}
          <Leader>{detail}</Leader>
        </li>
      ))}
    </ul>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}
