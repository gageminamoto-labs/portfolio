interface ShadeProps {
  /** From 1, the lightest, to 4. */
  level?: number
  /** Shown inside when its row is pointed at. */
  children?: number
}

/** One square or block in the 2026 charts. The same numbers are always there for screen readers, so this is only drawn. */
export const Shade = ({ level, children }: ShadeProps) => (
  <i data-shade={level} aria-hidden="true" data-no-markdown>
    {children}
  </i>
)
