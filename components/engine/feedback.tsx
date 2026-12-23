'use client'

import { useCallback, useEffect, useState } from 'react'
import { Agentation } from 'agentation'

/** Agentation draws inside this element's shadow root. */
const HOST = 'agentation-toolbar'
/** Its launcher ("Start feedback mode" / "Exit"); aria-expanded says whether it is on. */
const LAUNCHER = '[data-feedback-toolbar] button[aria-keyshortcuts*="Shift+F"]'

/*
 * The dock replaces Agentation's floating launcher: hide its toolbar while
 * collapsed. Markers and popups live elsewhere in the shadow root and stay.
 */
const HIDE_LAUNCHER = `
  [data-feedback-toolbar]:has(> [class*="collapsed___"]) { display: none !important; }
`

/**
 * Agentation, driven from the dock. The dock button sends Agentation's own
 * shortcut (⌘⇧F), so opening and closing behave as the library defines them.
 */
export function useFeedback() {
  const [active, setActive] = useState(false)

  useEffect(() => {
    let shadowObserver: MutationObserver | null = null

    const attach = () => {
      const root = document.querySelector(HOST)?.shadowRoot
      if (!root || shadowObserver) return !!shadowObserver

      const style = document.createElement('style')
      style.textContent = HIDE_LAUNCHER
      root.appendChild(style)

      const read = () => setActive(root.querySelector(LAUNCHER)?.getAttribute('aria-expanded') === 'true')
      read()
      shadowObserver = new MutationObserver(read)
      shadowObserver.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-expanded'] })
      return true
    }

    // Agentation mounts after hydration; wait for its host to appear.
    const bodyObserver = new MutationObserver(() => {
      if (attach()) bodyObserver.disconnect()
    })
    if (!attach()) bodyObserver.observe(document.body, { childList: true, subtree: true })

    return () => {
      bodyObserver.disconnect()
      shadowObserver?.disconnect()
    }
  }, [])

  const toggle = useCallback(() => {
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'f', shiftKey: true, metaKey: isMac, ctrlKey: !isMac, bubbles: true }),
    )
  }, [])

  return { active, toggle }
}

export function FeedbackTool() {
  return <Agentation endpoint="http://localhost:4747" />
}
