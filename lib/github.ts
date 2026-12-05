const GITHUB_USERNAME = "gageminamoto"

// Orgs whose public repos also feed the commit footer.
// Comma-separated list of org logins.
const ORGS = (process.env.GITHUB_ORGS ?? "gageminamoto-labs")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)

// Add one-off repos here that won't show up in the user's or orgs' repo lists
// (collabs, client orgs). Format: "owner/repo"
const EXTRA_REPOS = (process.env.GITHUB_EXTRA_REPOS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)

// Repos pulled from each listing call (personal account, and each org)
const REPOS_PER_SOURCE = 5

// Cap on how many discovered repos we then fetch commits from, so adding an org
// doesn't grow the number of GitHub calls without a limit. Explicitly listed
// EXTRA_REPOS are always included on top of these.
const MAX_DISCOVERED_REPOS = 8

interface RepoRef {
  full_name: string
  name: string
  pushedAt: string
}

function headers(): HeadersInit {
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

function orgReposUrl(org: string, params: string): string {
  return `https://api.github.com/orgs/${encodeURIComponent(org)}/repos?type=public&${params}`
}

function pushedTime(value: string): number {
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

// Fetch a repo listing and keep only public repos. Private repos are dropped
// explicitly: a GITHUB_TOKEN can read them, but this footer is public.
async function fetchRepoList(url: string): Promise<RepoRef[]> {
  const res = await fetch(url, { headers: headers() })
  if (!res.ok) {
    console.error(`[github] repo list fetch failed: ${res.status} ${url}`)
    return []
  }
  const repos = await res.json()
  if (!Array.isArray(repos)) return []

  const refs: RepoRef[] = []
  for (const repo of repos) {
    const fullName = repo?.full_name
    if (typeof fullName !== "string" || repo?.private === true) continue
    refs.push({
      full_name: fullName,
      name: repo?.name ?? fullName.split("/")[1] ?? fullName,
      pushedAt: repo?.pushed_at ?? "",
    })
  }
  return refs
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
      { headers: headers() }
    )
    if (!eventsRes.ok) {
      console.error(`[github] events fetch failed: ${eventsRes.status}`)
      return []
    }

    const events = await eventsRes.json()
    if (!Array.isArray(events)) return []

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

    // Always fetch from the repos API to get full commit history
    // (the events API only keeps ~90 days of data)
    const [personalRepos, ...orgRepoLists] = await Promise.all([
      fetchRepoList(reposUrl(`sort=pushed&per_page=${REPOS_PER_SOURCE}`)),
      ...ORGS.map((org) =>
        fetchRepoList(
          orgReposUrl(org, `sort=pushed&direction=desc&per_page=${REPOS_PER_SOURCE}`)
        )
      ),
    ])

    // Build the list of repos to fetch commits from: the most recently pushed
    // repos across my account and my orgs, then any hand-listed extras.
    // The org endpoint's sort options are limited, so sort here too.
    const discovered = [...personalRepos, ...orgRepoLists.flat()].sort(
      (a, b) => pushedTime(b.pushedAt) - pushedTime(a.pushedAt)
    )

    const allRepos: RepoRef[] = []
    const seen = new Set<string>()
    for (const repo of discovered) {
      if (seen.has(repo.full_name)) continue
      seen.add(repo.full_name)
      allRepos.push(repo)
      if (allRepos.length >= MAX_DISCOVERED_REPOS) break
    }

    // Add extra repos (collab repos, client orgs)
    for (const extra of EXTRA_REPOS) {
      if (seen.has(extra)) continue
      seen.add(extra)
      allRepos.push({
        full_name: extra,
        name: extra.split("/")[1] ?? extra,
        pushedAt: "",
      })
    }

    // Fetch commits from each repo, filtering by author
    const perRepo = allRepos.length
      ? Math.max(Math.ceil(limit / allRepos.length), 6)
      : 0
    for (const repo of allRepos) {
      const commitsRes = await fetch(
        `https://api.github.com/repos/${repo.full_name}/commits?author=${GITHUB_USERNAME}&per_page=${perRepo}`,
        { headers: headers() }
      )
      if (!commitsRes.ok) {
        console.error(
          `[github] commits fetch failed for ${repo.full_name}: ${commitsRes.status}`
        )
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

    return commits.slice(0, limit)
  } catch (error) {
    console.error("[github] fetchCommitHistory error:", error)
    return []
  }
}
