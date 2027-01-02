"use client"

import { useRef, useState, type KeyboardEvent } from "react"
import { shippedGroups, shippedMonths, shippedTotal } from "@/lib/shipped-2026"
import { Shade } from "./shade"

const GROUP_SHADES = [4, 2, 1]
/** Each block stands for this many. */
const PER_BLOCK = 10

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

/**
 * Stacks that grow upward, or to the right on phones. Pointing at a month shows its total, and the key switches from the
 * year's split to that month's. Tab reaches the chart once, then the left and right keys move through the months.
 */
export function MonthChart() {
  const [active, setActive] = useState<number | null>(null)
  const [stop, setStop] = useState(0)
  const list = useRef<HTMLOListElement>(null)

  const show = (month: number) => {
    setActive(month)
    setStop(month)
  }

  const handleKey = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    // Here the arrows belong to the months, not to the views around them.
    event.preventDefault()
    const next = Math.min(shippedMonths.length - 1, Math.max(0, stop + step))
    list.current?.querySelectorAll("button")[next]?.focus()
  }

  return (
    <>
      <ol
        ref={list}
        className={active === null ? "months" : "months picking"}
        onKeyDown={handleKey}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
        onBlur={() => setActive(null)}
      >
        {shippedMonths.map(({ name, total, groups }, month) => (
          <li key={name}>
            <button
              type="button"
              className={month === active ? "picked" : undefined}
              tabIndex={month === stop ? 0 : -1}
              onPointerEnter={(event) => event.pointerType === "mouse" && show(month)}
              onFocus={() => show(month)}
              onClick={() => show(month)}
            >
              <span>{name.toUpperCase()}</span>{" "}
              <span className="blocks" aria-hidden="true" data-no-markdown>
                {blocksFor(groups).map((level, index) => (
                  <Shade key={index} level={level} />
                ))}
              </span>
              <span className="total">{total}</span>
              <span className="sr-only">: {groups.map(({ group, total }) => `${group} ${total}`).join(", ")}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="key">
        {shippedGroups.map(({ group, total }, index) => (
          <span key={group}>
            <Shade level={GROUP_SHADES[index]} /> {group.toLowerCase()}{" "}
            {active === null
              ? `${Math.round((total / shippedTotal) * 100)}%`
              : shippedMonths[active].groups[index].total}{" "}
          </span>
        ))}
      </p>
    </>
  )
}
