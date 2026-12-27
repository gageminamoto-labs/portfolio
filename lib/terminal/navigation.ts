type Navigation = "first" | "forward" | "quiet"

let next: Navigation = "first"

/** How the page being shown was reached. Anything after the first page is a followed link unless told otherwise. */
export function takeNavigation(): Navigation {
  const navigation = next
  next = "forward"
  // The stylesheet reveals the first page. From here on that must not replay.
  const stopReveal = () => {
    document.documentElement.dataset.visited = ""
  }
  if (navigation === "first") setTimeout(stopReveal, 1000)
  else stopReveal()
  return navigation
}

/** The next page should appear without a wipe: back, forward, or arriving from search. */
export function expectQuietPage() {
  next = "quiet"
}
