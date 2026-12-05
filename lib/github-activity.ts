import { githubHeaders } from "@/lib/github"
import type { ActivityKind, LatestActivity } from "@/lib/activity-kinds"

export type { ActivityKind, LatestActivity }

const GITHUB_USERNAME = "gageminamoto"
const API = "https://api.github.com"
/** How long a lookup is reused before GitHub is asked again (seconds). */
export const ACTIVITY_REVALIDATE = 300

type GitHubEvent = {
  type: string
  created_at?: string
  repo?: { name?: string }
  payload?: Record<string, unknown> & {
    action?: string
    head?: string
    number?: number
    pull_request?: { number?: number }
    review?: { state?: string }
    commits?: { sha?: string; message?: string }[]
  }
}

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: githubHeaders(),
      next: { revalidate: ACTIVITY_REVALIDATE },
    })
    if (!res.ok) {
      console.error(`[github-activity] ${path} → ${res.status}`)
      return null
    }
    return (await res.json()) as T
  } catch (error) {
    console.error(`[github-activity] ${path} failed`, error)
    return null
  }
}

const shortRepo = (fullName: string) => fullName.split("/")[1] ?? fullName

/** Events that say something about a commit or pull request. */
function isRelevant(event: GitHubEvent): boolean {
  const action = event.payload?.action
  switch (event.type) {
    case "PushEvent":
      return typeof event.payload?.head === "string" && !/^0+$/.test(event.payload.head)
    case "PullRequestEvent":
      return action === "opened" || action === "reopened" || action === "closed" || action === "ready_for_review" || action === "converted_to_draft"
    case "PullRequestReviewEvent": {
      const state = event.payload?.review?.state?.toLowerCase()
      return state === "approved" || state === "changes_requested"
    }
    default:
      return false
  }
}

async function fromPullRequest(event: GitHubEvent, repo: string): Promise<LatestActivity | null> {
  const number = event.payload?.number ?? event.payload?.pull_request?.number
  if (!number) return null

  // Read the PR as it is now, so a PR that merged after the event shows "Merged".
  const pr = await getJson<{
    html_url: string
    title: string
    state: "open" | "closed"
    draft?: boolean
    merged_at?: string | null
  }>(`/repos/${repo}/pulls/${number}`)
  if (!pr) return null

  const detail = `${shortRepo(repo)}#${number}: ${pr.title}`
  const base = { url: pr.html_url, detail }

  if (pr.state === "closed") return { kind: pr.merged_at ? "merged" : "closed", ...base }
  if (event.type === "PullRequestReviewEvent") {
    const state = event.payload?.review?.state?.toLowerCase()
    return { kind: state === "approved" ? "approved" : "changes-requested", ...base }
  }
  return { kind: pr.draft ? "draft" : "open", ...base }
}

type CheckRun = { status: string; conclusion: string | null }

function checksKind(runs: CheckRun[]): ActivityKind | null {
  if (runs.length === 0) return null
  // A stale check is one GitHub expects to be re-run, so it counts as unfinished.
  if (runs.some((r) => r.status !== "completed" || r.conclusion === "stale")) return "checks-pending"
  const failed = ["failure", "timed_out", "cancelled", "action_required", "startup_failure"]
  if (runs.some((r) => r.conclusion && failed.includes(r.conclusion))) return "checks-failed"
  if (runs.every((r) => r.conclusion === "skipped" || r.conclusion === "neutral")) return "checks-skipped"
  return "checks-passed"
}

async function fromPush(event: GitHubEvent, repo: string): Promise<LatestActivity | null> {
  const sha = event.payload?.head
  if (!sha) return null

  const [commit, checks] = await Promise.all([
    getJson<{ html_url: string; commit: { message: string } }>(`/repos/${repo}/commits/${sha}`),
    getJson<{ check_runs: CheckRun[] }>(`/repos/${repo}/commits/${sha}/check-runs?per_page=100`),
  ])

  const hash = sha.slice(0, 7)
  const message =
    commit?.commit.message ??
    event.payload?.commits?.find((c) => c.sha === sha)?.message ??
    ""
  const base = {
    hash,
    url: commit?.html_url ?? `https://github.com/${repo}/commit/${sha}`,
    detail: `${shortRepo(repo)}@${hash}${message ? `: ${message.split("\n")[0]}` : ""}`,
  }

  if (/^revert\b/i.test(message)) return { kind: "reverted", ...base }
  return { kind: checksKind(checks?.check_runs ?? []) ?? "committed", ...base }
}

/**
 * The status of the most recent public commit or pull request activity:
 * a PR's state (draft, open, reviewed, merged, closed) or a push's checks.
 * Returns `{ kind: "unavailable" }` when GitHub can't be reached.
 */
export async function fetchLatestActivity(): Promise<LatestActivity> {
  const events = await getJson<GitHubEvent[]>(
    `/users/${GITHUB_USERNAME}/events/public?per_page=50`,
  )
  if (!Array.isArray(events)) return { kind: "unavailable" }

  // Walk newest first; fall through to the next event if one can't be read.
  for (const event of events.filter(isRelevant).slice(0, 3)) {
    const repo = event.repo?.name
    if (!repo) continue
    const activity =
      event.type === "PushEvent"
        ? await fromPush(event, repo)
        : await fromPullRequest(event, repo)
    if (activity) return { ...activity, at: event.created_at }
  }
  return { kind: "unavailable" }
}

export interface GitHubWeek {
  /** Pushes to public repos in the last seven days. */
  pushes: number
  /** The public repo with the most activity in the last seven days. */
  busiestRepo: { name: string; url: string } | null
}

/** A summary of the last seven days of public GitHub activity, or null if GitHub can't be reached. */
export async function fetchGitHubWeek(now: number): Promise<GitHubWeek | null> {
  // Same request as fetchLatestActivity, so Next.js serves it from one cached fetch.
  const events = await getJson<(GitHubEvent & { created_at?: string })[]>(
    `/users/${GITHUB_USERNAME}/events/public?per_page=50`,
  )
  if (!Array.isArray(events)) return null

  const weekAgo = now - 7 * 24 * 60 * 60 * 1000
  const recent = events.filter((e) => e.created_at && Date.parse(e.created_at) >= weekAgo)
  const counts = new Map<string, number>()
  for (const event of recent) {
    const repo = event.repo?.name
    if (repo) counts.set(repo, (counts.get(repo) ?? 0) + 1)
  }
  const [busiest] = [...counts.entries()].sort((a, b) => b[1] - a[1])
  return {
    pushes: recent.filter((e) => e.type === "PushEvent").length,
    busiestRepo: busiest ? { name: shortRepo(busiest[0]), url: `https://github.com/${busiest[0]}` } : null,
  }
}
