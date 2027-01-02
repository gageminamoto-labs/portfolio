/** Merged pull requests in 2026, by project and month, counted in Hawai'i time. The year is over, so these don't change.
 * Not every project is listed, and the totals only count the ones that are. */

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** In the order they are stacked in the chart, darkest first. */
export const GROUPS = ["Client", "Studio", "Personal"] as const

interface ShippedProject {
  /** Left out when the project can't be named yet. */
  name?: string
  url?: string
  group: (typeof GROUPS)[number]
  months: number[]
}

/** In the order they started. Client projects are counted together, so none are named. */
const projects: ShippedProject[] = [
  { name: "Mizen", url: "https://mizen.recipes", group: "Personal", months: [4, 61, 47, 21, 28, 16, 5, 12, 12, 23, 9, 16] },
  { name: "Portfolio", url: "/", group: "Personal", months: [0, 0, 62, 17, 18, 11, 13, 22, 9, 31, 10, 13] },
  { name: "Client Work", group: "Client", months: [0, 0, 6, 19, 11, 14, 43, 47, 6, 41, 45, 29] },
  { name: "Negi Studio", url: "https://negi.studio", group: "Studio", months: [0, 0, 0, 0, 0, 12, 31, 14, 39, 47, 36, 33] },
  { group: "Personal", months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 21, 99] },
  { name: "Negi Tools", group: "Studio", months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7] },
]

const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0)

export const shippedProjects = projects.map((project) => ({ ...project, total: sum(project.months) }))

export const shippedMonths = MONTHS.map((name, month) => ({
  name,
  total: sum(projects.map(({ months }) => months[month])),
  groups: GROUPS.map((group) => ({
    group,
    total: sum(projects.filter((project) => project.group === group).map(({ months }) => months[month])),
  })),
}))

export const shippedGroups = GROUPS.map((group) => ({
  group,
  total: sum(shippedProjects.filter((project) => project.group === group).map(({ total }) => total)),
}))

export const shippedTotal = sum(shippedProjects.map(({ total }) => total))
