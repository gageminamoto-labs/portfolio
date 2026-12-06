"use client"

import { useEffect, useState } from "react"

/** Working hours: Monday–Friday, 9am–5pm Hawaiʻi time. */
const TIME_ZONE = "Pacific/Honolulu"
const START_HOUR = 9
const END_HOUR = 17
const WORK_DAYS = new Set(["Mon", "Tue", "Wed", "Thu", "Fri"])

export function isWorkingHours(now: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(now)
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? ""
  const hour = Number(parts.find((p) => p.type === "hour")?.value)
  return WORK_DAYS.has(weekday) && hour >= START_HOUR && hour < END_HOUR
}

/**
 * Status dot on the avatar: green during working hours, grey otherwise.
 * Worked out in the browser (and rechecked each minute) so a cached page
 * never shows a stale status; it fades in once known.
 */
export function OnlineDot() {
  const [online, setOnline] = useState<boolean | null>(null)

  useEffect(() => {
    const update = () => setOnline(isWorkingHours())
    update()
    const timer = setInterval(update, 60_000)
    return () => clearInterval(timer)
  }, [])

  const label =
    online === null
      ? undefined
      : online
        ? "Online: working hours in Hawaiʻi"
        : "Away: outside working hours (9–5 HST, Mon–Fri)"

  return (
    <span
      role={online === null ? undefined : "img"}
      aria-label={label}
      title={label}
      className="absolute left-[72.9%] top-[77.35%] size-[21.97%] rounded-full border-[0.092em] border-[#0a1026] transition-[opacity,background-color] duration-300 ease-out data-[online=false]:bg-[#5d6789] data-[online=true]:bg-[#3aaf75]"
      data-online={online === null ? undefined : String(online)}
      style={{ opacity: online === null ? 0 : 1 }}
    />
  )
}
