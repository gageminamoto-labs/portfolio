"use client"

import { BrokenLine } from "@/components/terminal/broken-line"
import { Page } from "@/components/terminal/page"
import { useRetry } from "@/components/terminal/use-retry"

export default function WritingError({ reset }: { reset: () => void }) {
  const { retry, busy } = useRetry(reset)
  return (
    <Page path={[{ label: "NOTES" }]}>
      <BrokenLine message="Lost the connection on the way to the notes." onRetry={retry} busy={busy} />
    </Page>
  )
}
