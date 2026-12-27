import type { ReactNode } from "react"
import type { Entry } from "@/lib/portfolio-data"
import { Link } from "./link"

const DOTS = ".".repeat(70)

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

export function Rows({ entries }: { entries: Entry[] }) {
  return (
    <ul>
      {entries.map(({ name, url, detail, tag, years }) => (
        <li key={`${name}-${url ?? detail}`} className="row">
          {/* The spaces aren't drawn. They keep the words apart in the Markdown version. */}
          {years && <span className="years">{years}</span>}{" "}
          {url ? <Link href={url}>{name}</Link> : <span>{name}</span>}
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
