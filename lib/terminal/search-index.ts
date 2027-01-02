import { portfolioData, type Entry } from "@/lib/portfolio-data"

export interface SearchEntry {
  title: string
  /** A page, an outside address, or "theme:" and a theme to switch to. */
  href: string
  /** What it is, e.g. "project". Searching for this finds it too. */
  kind: string
  /** Extra words that should find it. */
  keywords?: string
}

const fromEntries = (entries: Entry[], kind: string): SearchEntry[] =>
  entries.flatMap(({ name, url, detail }) => (url ? [{ title: name, href: url, kind, keywords: detail }] : []))

/** The site's own pages, listed by the menu before anything is typed. */
export const PAGES: SearchEntry[] = [
  { title: "Home", href: "/", kind: "page" },
  { title: "Notes", href: "/writing", kind: "page", keywords: "writing blog posts" },
  { title: "Info", href: "/about", kind: "page", keywords: "about bio work speaking" },
  { title: "Early design resources", href: "/early-design", kind: "page", keywords: "reading list" },
  { title: "Shipped in 2026", href: "/2026", kind: "page", keywords: "year review recap receipt pull requests" },
]

/** What search knows straight away. Notes come from /api/search. */
export const STATIC_ENTRIES: SearchEntry[] = [
  ...PAGES,
  ...fromEntries(portfolioData.projects, "project"),
  ...fromEntries(portfolioData.sideProjects, "project"),
  { title: "Dark theme", href: "theme:dark", kind: "setting", keywords: "mode switch toggle change appearance" },
  { title: "Light theme", href: "theme:light", kind: "setting", keywords: "mode switch toggle change appearance" },
  {
    title: "System theme",
    href: "theme:system",
    kind: "setting",
    keywords: "mode switch toggle change appearance auto automatic default computer device",
  },
  { title: "Resume", href: "/resume.pdf", kind: "contact", keywords: "cv work experience" },
  { title: "Email me", href: `mailto:${portfolioData.email}`, kind: "contact", keywords: "mail" },
  ...portfolioData.socials.map(({ label, url }) => ({ title: label, href: url, kind: "contact", keywords: "social" })),
  ...fromEntries(portfolioData.speaking, "talk"),
]

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ʻ‘’']/g, "")
    .toLowerCase()

/** Every word must match. Titles that start with the search come first. */
export function findEntries(entries: SearchEntry[], query: string, limit = 8): SearchEntry[] {
  const search = plain(query).trim()
  if (!search) return []
  const words = search.split(/\s+/)
  return entries
    .flatMap((entry, index) => {
      const title = plain(entry.title)
      const text = `${title} ${plain(entry.kind)} ${plain(entry.keywords ?? "")}`
      if (!words.every((word) => text.includes(word))) return []
      const rank = title.startsWith(search) ? 0 : ` ${title}`.includes(` ${search}`) ? 1 : title.includes(search) ? 2 : 3
      return [{ entry, rank, index }]
    })
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, limit)
    .map(({ entry }) => entry)
}
