"use client"

import { useSyncExternalStore } from "react"

/** Which side panel is open on the homepage, kept in the URL (`?view=about`)
 * so a panel can be linked to directly and survives a reload. */
export type HomeView = "about" | "writing"

const VIEWS: HomeView[] = ["about", "writing"]
const CHANGE_EVENT = "homeviewchange"

function readView(): HomeView | null {
  const view = new URLSearchParams(window.location.search).get("view")
  return VIEWS.includes(view as HomeView) ? (view as HomeView) : null
}

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener("popstate", onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

let lastOpened: HomeView | null = null

/** The panel most recently opened, so focus can return to its link on close. */
export function lastOpenedHomeView(): HomeView | null {
  return lastOpened
}

export function setHomeView(view: HomeView | null) {
  if (view) lastOpened = view
  const url = new URL(window.location.href)
  if (view) url.searchParams.set("view", view)
  else url.searchParams.delete("view")
  // Replace rather than push, so opening panels doesn't fill the back button.
  window.history.replaceState(window.history.state, "", url)
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function useHomeView(): HomeView | null {
  return useSyncExternalStore(subscribe, readView, () => null)
}
