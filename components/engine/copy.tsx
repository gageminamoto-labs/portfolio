'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { setTextEdits, useTextEdits } from './text-store'

/*
 * Copy edited in place in Type mode. Edits are kept by text id
 * (e.g. "lead:title"), so both content themes show them.
 */

type CopyState = { text: Record<string, string>; version: number; enabled: boolean }
type CopyEditing = CopyState & { reset: () => void; apply: () => Promise<void> }

const CopyContext = createContext<CopyState>({ text: {}, version: 0, enabled: false })

export function CopyProvider({ value, children }: { value: CopyState; children: ReactNode }) {
  return <CopyContext.Provider value={value}>{children}</CopyContext.Provider>
}

/** True in Type mode, when text is for editing rather than following. */
export function useCopyEditable() {
  return useContext(CopyContext).enabled
}

export function useCopyText(id: string, fallback: string) {
  return useContext(CopyContext).text[id] ?? fallback
}

/** A run of editable text. `lines` draws it as several bars in the Wireframe view. */
export function Copy({ id, value, lines = false }: { id: string; value: string; lines?: boolean }) {
  const { text, version } = useContext(CopyContext)
  const shown = text[id] ?? value
  // A new key after every edit gives React a fresh text node, since the
  // browser rewrites the old one while the text is being edited.
  return (
    <span key={`${version}`} className={lines ? 'ink-lines' : 'ink'} data-edit={id}>
      {shown}
    </span>
  )
}

/** While `enabled`, clicking text in the card edits it. */
export function useCopyEditing(cardRef: RefObject<HTMLElement | null>, enabled: boolean): CopyEditing {
  const text = useTextEdits()
  const textRef = useRef(text)
  useEffect(() => {
    textRef.current = text
  }, [text])
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const card = cardRef.current
    if (!card || !enabled) return

    let editing: { el: HTMLElement; id: string; original: string; cleanup: () => void } | null = null

    const finish = (keep: boolean) => {
      if (!editing) return
      const { el, id, original, cleanup } = editing
      editing = null
      cleanup()
      const next = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
      el.removeAttribute('contenteditable')
      el.removeAttribute('data-editing')
      window.getSelection()?.removeAllRanges()
      if (keep && next && next !== original) setTextEdits({ ...textRef.current, [id]: next })
      setVersion((v) => v + 1)
    }

    const start = (el: HTMLElement) => {
      const id = el.dataset.edit!
      el.setAttribute('contenteditable', 'plaintext-only')
      if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true')
      el.setAttribute('data-editing', '')
      el.spellcheck = false

      const onKey = (e: KeyboardEvent) => {
        // Keep the page's shortcuts (G, S, T, Esc) out of the text.
        e.stopPropagation()
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault()
          finish(true)
        } else if (e.key === 'Escape') {
          e.preventDefault()
          finish(false)
        }
      }
      const onBlur = () => finish(true)
      el.addEventListener('keydown', onKey)
      el.addEventListener('blur', onBlur)

      editing = {
        el,
        id,
        original: el.textContent ?? '',
        cleanup: () => {
          el.removeEventListener('keydown', onKey)
          el.removeEventListener('blur', onBlur)
        },
      }

      el.focus({ preventScroll: true })
      const range = document.createRange()
      range.selectNodeContents(el)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
    }

    // Capture, so a title's button doesn't open the story.
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-edit]')
      if (!el || !card.contains(el)) return
      e.preventDefault()
      e.stopPropagation()
      if (editing?.el === el) return
      finish(true)
      start(el)
    }

    card.addEventListener('click', onClick, true)
    return () => {
      card.removeEventListener('click', onClick, true)
      finish(true)
    }
  }, [cardRef, enabled])

  const reset = useCallback(() => {
    setTextEdits({})
    setVersion((v) => v + 1)
  }, [])

  /** Writes the edits into the source (development only), then clears them here. */
  const apply = useCallback(async () => {
    const res = await fetch('/api/text-edits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ edits: textRef.current }),
    })
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `Saving failed (${res.status}).`)
    setTextEdits({})
  }, [])

  return { text, version, enabled, reset, apply }
}
