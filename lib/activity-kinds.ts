/** Kinds of GitHub activity the homepage footer can show (one icon each in /icons/status). */
export type ActivityKind =
  | "draft"
  | "open"
  | "changes-requested"
  | "approved"
  | "merged"
  | "closed"
  | "committed"
  | "checks-pending"
  | "checks-passed"
  | "checks-failed"
  | "checks-skipped"
  | "reverted"
  | "unavailable"

export const ACTIVITY_KINDS: ActivityKind[] = [
  "draft",
  "open",
  "changes-requested",
  "approved",
  "merged",
  "closed",
  "committed",
  "checks-pending",
  "checks-passed",
  "checks-failed",
  "checks-skipped",
  "reverted",
  "unavailable",
]

export interface LatestActivity {
  kind: ActivityKind
  /** Short commit hash, shown after "Committed". */
  hash?: string
  /** Link to the PR or commit on GitHub. */
  url?: string
  /** Longer description for hover and screen readers, e.g. "repo#12: Fix nav". */
  detail?: string
  /** When it happened (ISO time of the GitHub event). */
  at?: string
}
