/**
 * What you're working on in Linear, for the homepage footer.
 *
 * Linear issues are often private or client work, so only issues with a
 * chosen label (default "Portfolio") are shown. Add that label to anything
 * you're happy to show publicly. Needs LINEAR_API_KEY (a personal API key
 * from Linear → Settings → Security & access); LINEAR_PUBLIC_LABEL changes
 * the label name.
 */
const API = "https://api.linear.app/graphql"

const QUERY = `query CurrentWork($label: String!) {
  viewer {
    assignedIssues(
      first: 1
      orderBy: updatedAt
      filter: { state: { type: { eq: "started" } }, labels: { name: { eqIgnoreCase: $label } } }
    ) {
      nodes { title project { name } }
    }
  }
}`

type Response = {
  data?: { viewer?: { assignedIssues?: { nodes?: { title: string; project?: { name: string } | null }[] } } }
}

/** The title of your most recently updated in-progress issue with the public label, or null. */
export async function fetchCurrentLinearWork(): Promise<string | null> {
  const key = process.env.LINEAR_API_KEY
  if (!key) return null
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: key },
      body: JSON.stringify({ query: QUERY, variables: { label: process.env.LINEAR_PUBLIC_LABEL ?? "Portfolio" } }),
      next: { revalidate: 300 },
    })
    if (!res.ok) {
      console.error(`[linear] ${res.status}`)
      return null
    }
    const json = (await res.json()) as Response
    return json.data?.viewer?.assignedIssues?.nodes?.[0]?.title ?? null
  } catch (error) {
    console.error("[linear] failed", error)
    return null
  }
}
