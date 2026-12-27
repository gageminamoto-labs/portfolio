"use client"

import { useLinkStatus } from "next/link"

/** Blinks after a followed link while its page is on the way. */
export function PendingCursor() {
  const { pending } = useLinkStatus()
  return pending ? (
    <span className="pending" aria-hidden="true">
      _
    </span>
  ) : null
}
