import type { ReactNode } from "react"
import { MONTHS, shippedGroups, shippedMonths, shippedProjects, shippedTotal } from "@/lib/shipped-2026"

const format = (number: number) => number.toLocaleString("en-US")

/** From 1, the lightest, to 4. An empty month has no shade. */
const shadeOf = (count: number) => (count === 0 ? undefined : count < 10 ? 1 : count < 30 ? 2 : count < 60 ? 3 : 4)
const GROUP_SHADES = [4, 2, 1]
/** Each block in the month chart stands for this many. */
const PER_BLOCK = 10

function Name({ children }: { children?: string }) {
  if (children) return children
  return (
    <>
      <span className="redacted" aria-hidden="true" data-no-markdown />
      <span className="sr-only">Redacted</span>
    </>
  )
}

const Shade = ({ level }: { level?: number }) => <i data-shade={level} aria-hidden="true" data-no-markdown />

/** Every project by month. On phones the name and total sit above the months, so the roles are spelled out. */
export function HeatMap() {
  return (
    <>
      <table className="heat" role="table" aria-label="Merged pull requests by project and month">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader">
              <span className="sr-only">Project</span>
            </th>
            {MONTHS.map((month) => (
              <th key={month} role="columnheader">
                <span aria-hidden="true" data-no-markdown>
                  {month[0]}
                </span>
                <span className="sr-only">{month}</span>
              </th>
            ))}
            <th role="columnheader">
              <span className="sr-only">Total</span>
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {shippedProjects.map(({ name, months, total }) => (
            <tr key={name ?? "redacted"} role="row">
              <th scope="row" role="rowheader">
                <Name>{name}</Name>
              </th>
              {months.map((count, month) => (
                <td key={MONTHS[month]} role="cell">
                  <Shade level={shadeOf(count)} />
                  <span className="sr-only">{count}</span>
                </td>
              ))}
              <td role="cell">{total}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="key" aria-hidden="true" data-no-markdown>
        <span>
          less <Shade level={1} /> <Shade level={2} /> <Shade level={3} /> <Shade level={4} /> more
        </span>
      </p>
    </>
  )
}

/** Even the quietest month gets a block. */
const heightOf = (total: number) => (total === 0 ? 0 : Math.max(1, Math.round(total / PER_BLOCK)))

/** Blocks for one month. Rounding the running total keeps the height of the whole stack right. */
function blocksFor(groups: { total: number }[]) {
  let running = 0
  return groups.flatMap(({ total }, group) => {
    const before = heightOf(running)
    running += total
    return Array.from({ length: heightOf(running) - before }, () => GROUP_SHADES[group])
  })
}

/** Stacks that grow upward, or to the right on phones. */
export function MonthChart() {
  return (
    <>
      <ol className="months">
        {shippedMonths.map(({ name, total, groups }) => (
          <li key={name}>
            <span>{name.toUpperCase()}</span>{" "}
            <span className="blocks" aria-hidden="true" data-no-markdown>
              {blocksFor(groups).map((level, index) => (
                <Shade key={index} level={level} />
              ))}
            </span>
            <span>{total}</span>
            <span className="sr-only">: {groups.map(({ group, total }) => `${group} ${total}`).join(", ")}</span>
          </li>
        ))}
      </ol>
      <p className="key">
        {shippedGroups.map(({ group, total }, index) => (
          <span key={group}>
            <Shade level={GROUP_SHADES[index]} /> {group.toLowerCase()} {Math.round((total / shippedTotal) * 100)}%{" "}
          </span>
        ))}
      </p>
    </>
  )
}

const Rule = ({ of }: { of: "=" | "-" }) => (
  <div className="rule" aria-hidden="true" data-no-markdown>
    {of.repeat(40)}
  </div>
)

const Line = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <li>
    <span>{label}</span> <span>{children}</span>
  </li>
)

/** Code 128 for https://gageminamoto.com. */
const BARCODE =
  "M0 0h2v1h-2zM3 0h1v1h-1zM6 0h1v1h-1zM11 0h1v1h-1zM14 0h2v1h-2zM20 0h1v1h-1zM22 0h1v1h-1zM25 0h4v1h-4zM30 0h1v1h-1zM33 0h1v1h-1zM36 0h4v1h-4zM41 0h1v1h-1zM44 0h1v1h-1zM46 0h1v1h-1zM49 0h4v1h-4zM55 0h1v1h-1zM57 0h4v1h-4zM63 0h1v1h-1zM66 0h3v1h-3zM71 0h1v1h-1zM74 0h2v1h-2zM77 0h1v1h-1zM79 0h3v1h-3zM84 0h2v1h-2zM88 0h1v1h-1zM90 0h3v1h-3zM95 0h2v1h-2zM99 0h1v1h-1zM102 0h2v1h-2zM105 0h1v1h-1zM110 0h1v1h-1zM113 0h1v1h-1zM115 0h2v1h-2zM121 0h1v1h-1zM124 0h2v1h-2zM127 0h1v1h-1zM132 0h1v1h-1zM134 0h2v1h-2zM138 0h1v1h-1zM143 0h4v1h-4zM148 0h3v1h-3zM152 0h1v1h-1zM154 0h1v1h-1zM159 0h2v1h-2zM162 0h1v1h-1zM165 0h2v1h-2zM171 0h1v1h-1zM173 0h1v1h-1zM176 0h1v1h-1zM179 0h1v1h-1zM181 0h2v1h-2zM187 0h4v1h-4zM192 0h3v1h-3zM196 0h1v1h-1zM198 0h1v1h-1zM202 0h4v1h-4zM207 0h1v1h-1zM209 0h1v1h-1zM212 0h4v1h-4zM217 0h1v1h-1zM220 0h1v1h-1zM224 0h4v1h-4zM229 0h1v1h-1zM231 0h1v1h-1zM234 0h2v1h-2zM238 0h3v1h-3zM242 0h1v1h-1zM247 0h1v1h-1zM249 0h2v1h-2zM253 0h1v1h-1zM257 0h4v1h-4zM262 0h1v1h-1zM264 0h4v1h-4zM269 0h3v1h-3zM273 0h1v1h-1zM275 0h4v1h-4zM280 0h1v1h-1zM284 0h1v1h-1zM286 0h2v1h-2zM291 0h3v1h-3zM295 0h1v1h-1zM297 0h2v1h-2z"

export function Receipt() {
  const items = [...shippedProjects].sort((a, b) => b.total - a.total)
  const months = [...shippedMonths].sort((a, b) => b.total - a.total)
  const describe = ({ name, total }: { name: string; total: number }) => `${name} (${total})`
  return (
    <div className="receipt">
      <p>What Gage shipped in 2026</p>
      <Rule of="=" />
      <ul>
        <Line label="Item">Merged PRs</Line>
      </ul>
      <Rule of="-" />
      <ul>
        {items.map(({ name, total }) => (
          <Line key={name ?? "redacted"} label={<Name>{name}</Name>}>
            {total}
          </Line>
        ))}
      </ul>
      <Rule of="-" />
      <ul>
        {shippedGroups.map(({ group, total }) => (
          <Line key={group} label={group}>
            {total}
          </Line>
        ))}
      </ul>
      <Rule of="=" />
      <ul>
        <Line label="Total">{format(shippedTotal)}</Line>
      </ul>
      <Rule of="=" />
      <ul>
        <Line label="Items">{items.length}</Line>
        <Line label="Busiest month">{describe(months[0])}</Line>
        <Line label="Quietest month">{describe(months[months.length - 1])}</Line>
        <Line label="Avg per month">{Math.round(shippedTotal / MONTHS.length)}</Line>
      </ul>
      <p>
        No refunds. Reverts accepted.
        <br />
        Mahalo, see you in 2027
      </p>
      {/* The space around the bars is part of the code. Scanners need it. */}
      <svg viewBox="-10 0 319 1" preserveAspectRatio="none" role="img" aria-label="Barcode for gageminamoto.com" data-no-markdown>
        <path d={BARCODE} />
      </svg>
    </div>
  )
}
