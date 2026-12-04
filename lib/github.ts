import { formatDistanceToNowStrict } from "date-fns"

const GITHUB_USERNAME = "gageminamoto"

// Add org/collab repos here that won't show up in the user's public repos list
// Format: "owner/repo"
const EXTRA_REPOS = (process.env.GITHUB_EXTRA_REPOS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)

export function githubHeaders(): HeadersInit {
  const h: HeadersInit = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "gageminamoto-portfolio",
  }
  if (process.env.GITHUB_TOKEN) {
    h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  }
  return h
}

function reposUrl(params: string): string {
  if (process.env.GITHUB_TOKEN) {
    return `https://api.github.com/user/repos?type=owner&${params}`
  }
  return `https://api.github.com/users/${GITHUB_USERNAME}/repos?${params}`
}

export interface CommitHistoryItem {
  sha: string
  hash: string
  message: string
  repoName: string
  repoFullName: string
  date: string        // ISO string
  authorName: string
  authorAvatar: string
  url: string         // link to commit on GitHub
  isPush: boolean     // was this the HEAD commit of a push event?
}

export async function fetchCommitHistory(
  limit: number = 30
): Promise<CommitHistoryItem[]> {
  try {
    // Use the events API for activity feed — gives push events across all repos
    const eventsRes = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/events?per_page=100`,
      { headers: githubHeaders() }
    )
    if (!eventsRes.ok) {
      console.error(`[github] events fetch failed: ${eventsRes.status}`)
      return []
    }

    const events = await eventsRes.json()
    console.log("[v0] events response type:", typeof events, "isArray:", Array.isArray(events), "length:", Array.isArray(events) ? events.length : "N/A")
    if (!Array.isArray(events)) return []

    const eventTypes = events.slice(0, 10).map((e: { type: string }) => e.type)
    console.log("[v0] first 10 event types:", eventTypes)

    const commits: CommitHistoryItem[] = []

    for (const event of events) {
      if (event.type !== "PushEvent") continue
      const repoName = (event.repo?.name as string)?.split("/")[1] ?? event.repo?.name
      const repoFullName = event.repo?.name as string
      const eventCommits = event.payload?.commits

      if (!Array.isArray(eventCommits)) continue

      for (let i = eventCommits.length - 1; i >= 0; i--) {
        const c = eventCommits[i]
        commits.push({
          sha: c.sha,
          hash: (c.sha as string).slice(0, 7),
          message: (c.message as string)?.split("\n")[0] ?? "",
          repoName,
          repoFullName,
          date: event.created_at as string,
          authorName: c.author?.name ?? event.actor?.display_login ?? GITHUB_USERNAME,
          authorAvatar: event.actor?.avatar_url ?? "",
          url: `https://github.com/${repoFullName}/commit/${c.sha}`,
          isPush: i === eventCommits.length - 1,
        })

        if (commits.length >= limit) break
      }
      if (commits.length >= limit) break
    }

    // Always fetch from repos API to get full commit history
    // (events API only keeps ~90 days of data and misses org repos)
    console.log("[v0] fetching commits from repos API")
    const reposRes = await fetch(
      reposUrl("sort=pushed&per_page=5"),
      { headers: githubHeaders() }
    )

    // Build a list of all repos to fetch from: user repos + extra (org/collab) repos
    const allRepos: { full_name: string; name: string }[] = []

    if (reposRes.ok) {
      const repos = await reposRes.json()
      if (Array.isArray(repos)) {
        for (const repo of repos) {
          allRepos.push({ full_name: repo.full_name, name: repo.name })
        }
      }
    }

    // Add extra repos (org repos, collab repos)
    for (const extra of EXTRA_REPOS) {
      const name = extra.split("/")[1] ?? extra
      if (!allRepos.some((r) => r.full_name === extra)) {
        allRepos.push({ full_name: extra, name })
      }
    }

    console.log("[v0] repos to fetch:", allRepos.map((r) => r.full_name))

    // Fetch commits from each repo, filtering by author
    const perRepo = Math.max(Math.ceil(limit / allRepos.length), 6)
    for (const repo of allRepos) {
      const commitsRes = await fetch(
        `https://api.github.com/repos/${repo.full_name}/commits?author=${GITHUB_USERNAME}&per_page=${perRepo}`,
        { headers: githubHeaders() }
      )
      if (!commitsRes.ok) {
        console.log("[v0] failed to fetch commits for", repo.full_name, commitsRes.status)
        continue
      }
      const repoCommits = await commitsRes.json()
      if (!Array.isArray(repoCommits)) continue

      for (const c of repoCommits) {
        // Deduplicate by sha (events API may have already added it)
        if (commits.some((existing) => existing.sha === c.sha)) continue

        commits.push({
          sha: c.sha,
          hash: (c.sha as string).slice(0, 7),
          message: (c.commit?.message as string)?.split("\n")[0] ?? "",
          repoName: repo.name,
          repoFullName: repo.full_name,
          date: c.commit?.committer?.date ?? c.commit?.author?.date ?? "",
          authorName: c.commit?.author?.name ?? GITHUB_USERNAME,
          authorAvatar: c.author?.avatar_url ?? "",
          url: c.html_url ?? `https://github.com/${repo.full_name}/commit/${c.sha}`,
          isPush: false,
        })
      }
    }

    // Sort all commits by date descending
    commits.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    console.log("[v0] total commits returned:", commits.length)
    return commits.slice(0, limit)
  } catch (error) {
    console.error("[github] fetchCommitHistory error:", error)
    return []
  }
}
