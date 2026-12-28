export type Navigation = "first" | "forward" | "back" | "quiet"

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

/** The next page should appear without a wipe, because search draws its own. */
export function expectQuietPage() {
  next = "quiet"
}

/** The browser's back or forward button. Some browsers animate a swipe themselves, and twice would be too much. */
export function expectHistoryPage(event: PopStateEvent) {
  next = event.hasUAVisualTransition ? "quiet" : "back"
}
