"use client"

import { useSyncExternalStore } from "react"
import Image from "next/image"
import {
  ACTIVITY_KINDS,
  type ActivityKind,
  type LatestActivity,
} from "@/lib/activity-kinds"

const LABELS: Record<ActivityKind, string> = {
  draft: "Draft",
  open: "Open",
  "changes-requested": "Changes requested",
  approved: "Approved",
  merged: "Merged",
  closed: "Closed",
  committed: "Committed",
  "checks-pending": "Checks pending",
  "checks-passed": "Checks passed",
  "checks-failed": "Checks failed",
  "checks-skipped": "Checks skipped",
  reverted: "Reverted",
  unavailable: "Commit unavailable",
}

const noopSubscribe = () => () => {}

function readPreviewKind(): ActivityKind | null {
  if (process.env.NODE_ENV !== "development") return null
  const kind = new URLSearchParams(window.location.search).get("status")
  return kind && (ACTIVITY_KINDS as string[]).includes(kind) ? (kind as ActivityKind) : null
}

/** In development, `?status=merged` (any kind) previews that state. */
function useDevPreview(activity: LatestActivity): LatestActivity {
  const preview = useSyncExternalStore(noopSubscribe, readPreviewKind, () => null)
  if (!preview) return activity
  return {
    kind: preview,
    hash: activity.hash ?? "489ca3f",
    url: activity.url,
    detail: activity.detail ?? "Preview",
  }
}

/** Footer line showing the state of the latest commit or pull request. */
export function ActivityStatus({ activity: live }: { activity: LatestActivity }) {
  const activity = useDevPreview(live)
  const label =
    activity.kind === "committed" && activity.hash
      ? `${LABELS.committed} ${activity.hash}`
      : LABELS[activity.kind]

  const content = (
    <>
      <Image
        src={`/icons/status/${activity.kind}.svg`}
        alt=""
        width={24}
        height={24}
        unoptimized
        className="size-[1em] shrink-0"
      />
      <span>{label}</span>
    </>
  )
  const className =
    "inline-flex items-center gap-[0.333em] leading-none text-[#7a8cdb]"

  if (!activity.url) {
    return <p className={className}>{content}</p>
  }

  return (
    <a
      href={activity.url}
      target="_blank"
      rel="noopener noreferrer"
      title={activity.detail}
      aria-label={`Latest GitHub activity: ${label}${activity.detail ? `, ${activity.detail}` : ""}`}
      className={`${className} rounded-sm transition-colors duration-150 ease-out hover:text-[#a3b1ec] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a8cdb] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0d1530]`}
    >
      {content}
    </a>
  )
}
