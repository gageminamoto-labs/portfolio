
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

export function activityLabel(activity: LatestActivity): string {
  return activity.kind === "committed" && activity.hash
    ? `${LABELS.committed} ${activity.hash}`
    : LABELS[activity.kind]
}

/** Footer status preview. Locally and on Vercel previews the DialKit panel
 * offers every state; "Live" shows what GitHub actually returned. The live
 * site doesn't render the panel, so the default ("Live") always applies. */
export const STATUS_OPTIONS = [
  { value: "live", label: "Live (GitHub)" },
  ...ACTIVITY_KINDS.map((kind) => ({ value: kind, label: LABELS[kind] })),
]

export function previewActivity(activity: LatestActivity, status: string): LatestActivity {
  if (status === "live" || !(ACTIVITY_KINDS as string[]).includes(status)) return activity
  return {
    kind: status as ActivityKind,
    hash: activity.hash ?? "489ca3f",
    url: activity.url,
    detail: activity.detail ?? "Preview",
    at: activity.at,
  }
}

export function ActivityIcon({ kind }: { kind: ActivityKind }) {
  return (
    <Image
      src={`/icons/status/${kind}.svg`}
      alt=""
      width={24}
      height={24}
      unoptimized
      className="size-[1em] shrink-0"
    />
  )
}
