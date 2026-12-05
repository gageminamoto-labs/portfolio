/**
 * Total homepage visits, kept in Upstash Redis through its REST API (no SDK).
 * Works with the env names from Vercel's Upstash integration (KV_REST_API_*)
 * or Upstash's own (UPSTASH_REDIS_REST_*). Without them, counting is off and
 * the footer leaves the visits line out.
 */
const KEY = "home:visits"

function store() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
  return url && token ? { url: url.replace(/\/$/, ""), token } : null
}

export function isVisitCountConfigured(): boolean {
  return store() !== null
}

async function command(path: string, method: "GET" | "POST"): Promise<number | null> {
  const s = store()
  if (!s) return null
  try {
    const res = await fetch(`${s.url}/${path}`, {
      method,
      headers: { Authorization: `Bearer ${s.token}` },
      cache: "no-store",
    })
    if (!res.ok) {
      console.error(`[visits] ${path} → ${res.status}`)
      return null
    }
    const { result } = (await res.json()) as { result: string | number | null }
    return result === null ? 0 : Number(result)
  } catch (error) {
    console.error(`[visits] ${path} failed`, error)
    return null
  }
}

export const readVisits = () => command(`get/${KEY}`, "GET")
export const countVisit = () => command(`incr/${KEY}`, "POST")
