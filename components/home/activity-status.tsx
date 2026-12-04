"use client"

import { useDialKit } from "dialkit"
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

/* Footer status preview. Locally and on Vercel previews the DialKit panel
 * offers every state; "Live" shows what GitHub actually returned. The live
 * site doesn't render the panel, so the default ("Live") always applies. */
const STATUS_PREVIEW = {
  status: {
    type: "select",
    options: [
      { value: "live", label: "Live (GitHub)" },
      ...ACTIVITY_KINDS.map((kind) => ({ value: kind, label: LABELS[kind] })),
    ],
    default: "live",
  },
} as const satisfies Parameters<typeof useDialKit>[1]

function usePreview(activity: LatestActivity): LatestActivity {
  const { status } = useDialKit("Footer status", STATUS_PREVIEW)
  if (status === "live" || !(ACTIVITY_KINDS as string[]).includes(status)) return activity
  return {
    kind: status as ActivityKind,
    hash: activity.hash ?? "489ca3f",
    url: activity.url,
    detail: activity.detail ?? "Preview",
  }
}

/** Footer line showing the state of the latest commit or pull request. */
export function ActivityStatus({ activity: live }: { activity: LatestActivity }) {
  const activity = usePreview(live)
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
