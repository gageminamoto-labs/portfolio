"use client"

import { useSyncExternalStore } from "react"
import { Agentation } from "agentation"

const STORAGE_KEY = "devtools-hidden"

/**
 * Agentation, in development only.
 * Add `?devtools=off` to any URL to hide it for the rest of the tab
 * session (handy for clean screenshots or testing on a phone/simulator);
 * `?devtools=on` brings it back.
 */
function readHidden() {
  const flag = new URLSearchParams(window.location.search).get("devtools")
  try {
    if (flag === "off") sessionStorage.setItem(STORAGE_KEY, "1")
    if (flag === "on") sessionStorage.removeItem(STORAGE_KEY)
    return sessionStorage.getItem(STORAGE_KEY) === "1"
  } catch {
    return flag === "off"
  }
}

const noSubscribe = () => () => {}

export function DevPanels() {
  // Hidden during the server render; decided from the URL on the client.
  const hidden = useSyncExternalStore(noSubscribe, readHidden, () => true)
  return hidden ? null : <Agentation endpoint="http://localhost:4747" />
}
