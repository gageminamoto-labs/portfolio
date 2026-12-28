"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

/** Asks the server for the page again, then clears the error. */
export function useRetry(reset: () => void) {
  const router = useRouter()
  const [busy, startTransition] = useTransition()
  const retry = () =>
    startTransition(() => {
      router.refresh()
      reset()
    })
  return { retry, busy }
}
