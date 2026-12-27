"use client"

import { BrokenLine } from "@/components/terminal/broken-line"
import { Page } from "@/components/terminal/page"
import { useRetry } from "@/components/terminal/use-retry"

export default function WritingError({ reset }: { reset: () => void }) {
  const { retry, busy } = useRetry(reset)
  return (
    <Page path={[{ label: "WRITING" }]}>
      <BrokenLine message="Lost the connection on the way to the writing." onRetry={retry} busy={busy} />
    </Page>
  )
}
