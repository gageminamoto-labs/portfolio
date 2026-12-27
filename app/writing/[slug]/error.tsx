"use client"

import { BrokenLine } from "@/components/terminal/broken-line"
import { Page } from "@/components/terminal/page"
import { useRetry } from "@/components/terminal/use-retry"

export default function ArticleError({ reset }: { reset: () => void }) {
  const { retry, busy } = useRetry(reset)
  return (
    <Page path={[{ label: "WRITING", href: "/writing" }]}>
      <BrokenLine message="Lost the connection on the way to this article." onRetry={retry} busy={busy} />
    </Page>
  )
}
