"use client"

import { CopyLinkButton } from "@/components/copy-link-button"

// Articles are always the night sky, so there is no theme switcher here; just copy link.
export function ArticleActions() {
  return (
    <div className="flex items-center" aria-label="Page actions">
      <CopyLinkButton iconClassName="translate-x-2" />
    </div>
  )
}
