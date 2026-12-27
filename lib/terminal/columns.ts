/** How many characters fit across an element. */
export function countColumns(element: HTMLElement): number {
  const probe = document.createElement("span")
  probe.textContent = ".".repeat(50)
  probe.style.cssText = "position:absolute;visibility:hidden"
  element.append(probe)
  const character = probe.getBoundingClientRect().width / 50
  probe.remove()
  return character ? Math.floor(element.clientWidth / character + 0.01) : 0
}

/** Runs a drawing step on a timer. With reduced motion it draws once and stops. */
export function tick(milliseconds: number, draw: () => void): () => void {
  draw()
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {}
  const timer = setInterval(() => {
    if (!document.hidden) draw()
  }, milliseconds)
  return () => clearInterval(timer)
}
