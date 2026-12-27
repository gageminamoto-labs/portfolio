import NextLink from "next/link"
import type { ReactNode } from "react"
import { PendingCursor } from "./pending-cursor"

interface LinkProps {
  href: string
  children: ReactNode
  className?: string
}

/** Stays in the site for our own pages, and opens files and anything else in a new tab. */
export function Link({ href, children, className }: LinkProps) {
  if ((href.startsWith("/") && !href.endsWith(".pdf")) || href.startsWith("#")) {
    return (
      <NextLink href={href} className={className}>
        {children}
        <PendingCursor />
      </NextLink>
    )
  }
  if (href.startsWith("mailto:")) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    )
  }
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
