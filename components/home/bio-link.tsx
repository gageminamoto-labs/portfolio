"use client"

import { setStarFlare } from "@/components/home/starfield"

const CLASS =
  "rounded-sm font-semibold text-white underline decoration-transparent decoration-1 underline-offset-[0.2em] transition-[text-decoration-color] duration-150 ease-out hover:decoration-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1530]"

/**
 * A bold link in the bio. Give it a `star` and hovering or focusing it makes
 * that star in the sky behind flare up, so each side project has its own star.
 */
export function BioLink({
  href,
  star,
  children,
}: {
  href: string
  star?: number
  children: React.ReactNode
}) {
  const on = star === undefined ? undefined : () => setStarFlare(star)
  const off = star === undefined ? undefined : () => setStarFlare(null)
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={CLASS}
      onPointerEnter={on}
      onPointerLeave={off}
      onFocus={on}
      onBlur={off}
    >
      {children}
    </a>
  )
}
