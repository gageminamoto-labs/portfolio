"use client"

import { useSyncExternalStore } from "react"
import { Agentation } from "agentation"
import { DialRoot } from "dialkit"

const STORAGE_KEY = "devtools-hidden"

/**
 * Tuning overlays: the DialKit panel and Agentation. Rendered in
 * development and on Vercel preview deployments, never on the live site.
 * Add `?devtools=off` to any URL to hide them for the rest of the tab
 * session (handy for clean screenshots or testing on a phone/simulator);
 * `?devtools=on` brings them back.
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

/**
 * `agentation`: "local" connects to the Agentation helper on your machine
 * (localhost:4747); "preview" runs without it, so annotations stay in the
 * browser and you copy them out; false hides it.
 */
export function DevPanels({ agentation }: { agentation: "local" | "preview" | false }) {
  // Hidden during the server render; decided from the URL on the client.
  const hidden = useSyncExternalStore(noSubscribe, readHidden, () => true)

  if (hidden) return null
  return (
    <>
      {agentation === "local" && <Agentation endpoint="http://localhost:4747" />}
      {agentation === "preview" && <Agentation />}
      {/* This component only mounts locally and on Vercel previews (see the
          root layout), so let DialKit render in those production builds too. */}
      <DialRoot productionEnabled />
    </>
  )
}
